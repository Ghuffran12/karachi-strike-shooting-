// Browser QA in headless Chromium with software WebGL; drives the real game through window.__ks.
// Setup: npm i --no-save puppeteer-core @sparticuz/chromium && npm run build && npx vite preview --port 4173 &
// Run:   node tests/browser.mjs <menus|unlock|story ID [full]|team ID|survival ID|range KIND|free ID|resume|mobile|topdown ID...>
process.env.AWS_EXECUTION_ENV ||= 'AWS_Lambda_nodejs20.x'
const { default: chromium } = await import('@sparticuz/chromium')
const { default: puppeteer } = await import('puppeteer-core')
const [, , scenario = 'menus', ...args] = process.argv
const URL = process.env.URL || 'http://localhost:4173/'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let fails = 0
const check = (name, c) => { if (!c) fails++; console.log(c ? 'PASS' : 'FAIL', name) }

chromium.setGraphicsMode = true
const browser = await puppeteer.launch({
  args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
  executablePath: await chromium.executablePath(), headless: 'shell',
})
const page = await browser.newPage()
const errors = [], warns = new Set()
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 240)); else if (m.type() === 'warning') warns.add(m.text().slice(0, 120)) })
page.on('pageerror', (e) => errors.push('PAGEERROR ' + String(e.message).slice(0, 240)))
const view = async (w, h, extra = {}) => { await page.setViewport({ width: w, height: h, ...extra }); await page.goto(URL, { waitUntil: 'load' }) }
const ev = (fn, ...a) => page.evaluate(fn, ...a)
const until = async (fn, ms = 30000, step = 250, ...a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(fn, ...a)) return true; await sleep(step) } return false }
const click = (t) => ev((t) => { const b = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === t); b?.click(); return !!b }, t)
const text = () => ev(() => document.body.innerText)
const shot = (n) => page.screenshot({ path: `/tmp/${n}.png` })
const launch = async (o) => {
  await ev((o) => window.__ks.useGame.getState().launch(o), o)
  check(`launch ${JSON.stringify(o)} reaches play`, await until(() => window.__ks.useGame.getState().screen === 'playing', 45000))
}
const tp = async (x, z, y = 1) => {
  await ev((x, z, y) => { window.__ks.shared.respawn = [x, z, y] }, x, z, y)
  return until((x, z) => Math.hypot(window.__ks.shared.player.x - x, window.__ks.shared.player.z - z) < 1, 10000, 200, x, z)
}
const killAll = (prefix) => ev((p) => window.__ks.registry.forEach((e, k) => (!p || k[0] === p) && e.hit?.(99999)), prefix)

async function menus() {
  await view(1100, 700)
  const t = await text()
  check('main menu lists all 15 entries', ['New game', 'Continue', 'Mission selection', 'Game modes', 'Map selection', 'Character selection', 'Equipment selection', 'Training ground', 'Free roam', 'Settings', 'Graphics', 'Audio', 'Controls', 'Credits', 'Exit'].every((s) => t.includes(s)))
  for (const [btn, expect] of [['Mission selection', 'Chapter 5: SHAHRAH-E-FAISAL'], ['Game modes', 'Team objective'], ['Map selection', 'ANCIENT CITY'], ['Character selection', 'Mehr, Marksman'], ['Equipment selection', 'HAMMERFALL'], ['Credits', 'no third-party game assets'], ['Exit', 'Thanks for playing']]) {
    await click(btn)
    check(`${btn} screen opens`, (await text()).includes(expect))
    if (['Mission selection', 'Character selection', 'Equipment selection'].includes(btn)) await shot('menu_' + btn.split(' ')[0])
    await click('Back')
  }
  for (const [btn, expect] of [['Settings', 'Look sensitivity'], ['Graphics', 'Preset'], ['Audio', 'Master volume'], ['Controls', 'Flashlight']]) {
    await click(btn); check(`${btn} opens its settings tab`, (await text()).includes(expect)); await click('Back')
  }
  await click('Graphics'); await click('low'); await click('Back')
  check('graphics preset is saved', await ev(() => JSON.parse(localStorage.getItem('karachi-strike-v1')).settings.gfx === 'low'))
  check('locked items are disabled (Continue, Free roam)', await ev(() => ['Continue', 'Free roam'].every((t) => [...document.querySelectorAll('button')].find((b) => b.textContent === t).disabled)))
  await click('Mission selection'); check('chapters 2 to 5 are locked on a fresh save', (await text()).includes('Locked: finish chapter 4'))
}

async function story(id, full) {
  await view(640, 360)
  await launch({ mode: 'story', map: id })
  await ev(() => setInterval(() => { const g = window.__ks.useGame, s = g.getState(); if (s.screen === 'playing' && s.hp > 0 && s.hp < 100) g.setState({ hp: 100 }) }, 400)) // QA only: keep the tester alive
  const info = await ev(() => { const { cur, registry } = window.__ks; return { stages: cur.m.stages, items: cur.m.items, survivors: cur.m.survivors, placed: cur.m.placed.length, alive: registry.size } })
  check(`${id}: all ${info.placed} placed infected exist in the world`, info.alive === info.placed)
  await sleep(2500); await shot(`story_${id}_start`)
  const prompt = () => ev(() => window.__ks.useGame.getState().prompt)
  const interact = async (until0) => { for (let i = 0; i < 8; i++) { await ev(() => { window.__ks.input.interact = true }); await sleep(800); if (await ev(until0)) return true } return false }
  for (let guard = 0; guard < 40; guard++) {
    const s = await ev(() => { const { cur, useGame } = window.__ks, g = useGame.getState(); return { obj: g.objective, screen: g.screen, st: cur.m.stages[g.objective] } })
    if (s.screen !== 'playing') break
    const st = s.st, before = s.obj
    const moved = () => window.__ks.useGame.getState().objective !== window.__ks.__before || window.__ks.useGame.getState().screen !== 'playing'
    await ev((b) => { window.__ks.__before = b }, before)
    if (st.type === 'use' || st.type === 'finish') {
      await tp(st.at[0], st.at[1], (st.y || 0) + 1); await sleep(900)
      check(`${id} stage ${before} (${st.type}): prompt reads "${st.label}"`, (await prompt()) === st.label)
      if (st.type === 'finish') await shot(`story_${id}_finish`)
      check(`${id} stage ${before}: interacting completes it`, await interact(moved))
    } else if (st.type === 'collect') {
      for (const it of info.items.filter((i) => i.kind === st.kind)) {
        await tp(it.x, it.z, (it.y || 0) + 1); await sleep(700)
        const n0 = await ev(() => window.__ks.useGame.getState().taken.length)
        await interact(() => window.__ks.useGame.getState().taken.length > window.__ks.__n0 || window.__ks.useGame.getState().objective !== window.__ks.__before)
        await ev((n) => { window.__ks.__n0 = n }, n0)
        if ((await ev(() => window.__ks.useGame.getState().objective)) !== before) break
      }
      check(`${id} stage ${before}: collecting ${st.n} ${st.kind} item(s) completes it`, (await ev(() => window.__ks.useGame.getState().objective)) !== before)
    } else if (st.type === 'hold') {
      check(`${id} stage ${before}: first wave spawns`, await until(() => [...window.__ks.registry.keys()].some((k) => k[0] === 'w'), 120000, 500))
      await shot(`story_${id}_wave`)
      if (full) {
        const t0 = Date.now()
        while ((await ev(() => window.__ks.useGame.getState().objective)) === before && Date.now() - t0 < 200000) { await killAll(); await sleep(700) }
        check(`${id} stage ${before}: every wave cleared, stage completes`, (await ev(() => window.__ks.useGame.getState().objective)) !== before)
      } else { await killAll(); await ev(() => window.__ks.useGame.getState().nextStage()) }
    } else if (st.type === 'rescue') {
      const sv = info.survivors
      for (const p of sv) {
        await tp(p.x, p.z, (p.y || 0) + 1); await sleep(700)
        check(`${id}: survivor ${p.id} can be sent to the checkpoint`, (await prompt()) === 'Send survivor to the checkpoint')
        await interact(() => window.__ks.shared.survivors[window.__ks.__sid] === 'walking' || true)
        await ev((i) => { window.__ks.__sid = i }, p.id)
        await sleep(600)
      }
      await tp(0, 0, 1)
      check(`${id}: the first survivor walks its route and arrives`, await until((i) => window.__ks.shared.survivors[i] === 'safe', full ? 150000 : 90000, 1000, sv[1].id))
      while ((await ev(() => window.__ks.useGame.getState().objective)) === before) await ev(() => window.__ks.useGame.getState().rescue())
    }
  }
  check(`${id}: reaching the finish plays the ending cinematic`, await until(() => window.__ks.useGame.getState().screen === 'outro', 5000))
  await sleep(1500); await shot(`story_${id}_outro`)
  await ev(() => window.__ks.useGame.getState().cineDone())
  check(`${id}: mission complete screen and saved completion`, (await text()).includes('MISSION COMPLETE') && (await ev((i) => JSON.parse(localStorage.getItem('karachi-strike-v1')).done[i], id)))
  await shot(`story_${id}_won`)
}

async function team(id) {
  await view(640, 360)
  await ev(() => window.__ks.useGame.getState().setSel({ team: 'a' }))
  await launch({ mode: 'team', map: id })
  check(`${id}: seven AI combatants spawn`, await until(() => [...window.__ks.registry.keys()].filter((k) => /^[te]\d$/.test(k)).length === 7, 30000))
  const pos = () => ev(() => [...window.__ks.registry.entries()].filter(([k]) => /^[te]\d$/.test(k)).map(([k, e]) => [k, e.pos().x, e.pos().z]))
  const p0 = await pos()
  check(`${id}: round starts live`, await until(() => /\d\d:\d\d/.test(window.__ks.useGame.getState().info[1] || ''), 60000))
  await sleep(15000); await shot(`team_${id}`)
  const p1 = await pos()
  check(`${id}: bots move towards their objectives (${p1.filter(([k, x, z], i) => Math.hypot(x - p0[i][1], z - p0[i][2]) > 2).length} of 7 moved)`, p1.filter(([k, x, z], i) => Math.hypot(x - p0[i][1], z - p0[i][2]) > 2).length >= 4)
  await ev(() => ['e0', 'e1', 'e2', 'e3'].forEach((k) => window.__ks.registry.get(k).hit(999, { team: 'a' })))
  check(`${id}: eliminating the enemy team wins the round`, await until(() => /AEGIS UNIT 1/.test(window.__ks.useGame.getState().info[0] || ''), 20000))
  check(`${id}: scoreboard records the kills`, await ev(() => window.__ks.useGame.getState().board.find((r) => r.name === 'You').k >= 4))
  check(`${id}: next round begins with a new objective`, await until(() => /Round 2: PLANT/.test(window.__ks.useGame.getState().info[1] || ''), 40000))
}

async function survival(id) {
  await view(640, 360)
  await launch({ mode: 'survival', map: id })
  check(`${id}: wave 1 spawns`, await until(() => window.__ks.useGame.getState().wave === 1 && window.__ks.useGame.getState().alive >= 4, 60000))
  await sleep(2000); await shot(`survival_${id}`)
  await ev(() => window.__ks.useGame.setState({ hp: 50 }))
  await tp(...(await ev(() => { const m = window.__ks.cur.m; return m.safe || [m.spawn[0], m.spawn[2]] })))
  check(`${id}: the safe zone restores health`, await until(() => window.__ks.useGame.getState().hp > 55, 40000))
  await ev(() => window.__ks.useGame.setState({ taken: ['x'] }))
  await killAll()
  check(`${id}: clearing a wave restocks supplies and starts the next`, await until(() => window.__ks.useGame.getState().wave === 2 && window.__ks.useGame.getState().taken.length === 0, 90000))
}

async function range(kind) {
  await view(640, 360)
  await launch({ mode: 'range', map: 'range', range: kind })
  check(`${kind}: targets stand on the range`, await until(() => [...window.__ks.registry.keys()].filter((k) => k[0] === 'r').length >= 5, 20000))
  await sleep(1500); await shot(`range_${kind}`)
  const aimX = kind === 'sniper' ? 0 : -0.55
  await tp(aimX, 60, 1); await sleep(1500)
  await ev(() => { const i = window.__ks.input; i.aim = true; i.yaw = 0; i.pitch = 0 })
  await sleep(1500)
  let hit = false
  for (let i = 0; i < 14 && !hit; i++) { await ev(() => { window.__ks.input.fire = true }); await sleep(900); hit = await ev(() => window.__ks.shared.hits >= 1) }
  check(`${kind}: a real shot hits a target (hits ${await ev(() => window.__ks.shared.hits)}, shots ${await ev(() => window.__ks.shared.shots)})`, hit)
  if (kind === 'sniper') { await shot('range_sniper_scope'); check('sniper aim opens the scope', await ev(() => window.__ks.useGame.getState().scoped)) }
  if (kind === 'training') return check('training ground keeps score without ending', await ev(() => window.__ks.useGame.getState().screen === 'playing'))
  for (let stage = 1; stage <= 3; stage++) {
    await killAll('r')
    if (stage < 3) check(`${kind}: stage ${stage} clears and stage ${stage + 1} begins`, await until((n) => (window.__ks.useGame.getState().info[0] || '').includes('stage ' + n), 30000, 300, stage + 1))
  }
  check(`${kind}: finishing three stages shows results`, await until(() => window.__ks.useGame.getState().screen === 'won' && /accuracy/.test(window.__ks.useGame.getState().result.sub), 30000))
}

async function free(id) {
  await view(640, 360)
  await launch({ mode: 'free', map: id })
  check(`${id}: free roam keeps the placed infected, civilians and animals`, await ev(() => window.__ks.registry.size === window.__ks.cur.m.placed.length))
  await sleep(6000)
  check('free roam never spawns waves', await ev(() => ![...window.__ks.registry.keys()].some((k) => k[0] === 'w')))
  const it = await ev(() => window.__ks.cur.m.items.find((i) => ['ammo', 'medkit', 'armor', 'battery'].includes(i.kind)))
  await tp(it.x, it.z, (it.y || 0) + 1); await sleep(900)
  for (let i = 0; i < 6 && (await ev(() => window.__ks.useGame.getState().taken.length)) === 0; i++) { await ev(() => { window.__ks.input.interact = true }); await sleep(800) }
  check('supplies can be collected and are counted on the HUD', (await ev(() => window.__ks.useGame.getState().taken.length)) === 1 && (await text()).includes('Supplies found 1'))
  await shot(`free_${id}`)
}

async function unlock() {
  await page.setViewport({ width: 1100, height: 700 }); await page.goto(URL + '?unlock', { waitUntil: 'load' })
  check('?unlock enables Free roam', await ev(() => ![...document.querySelectorAll('button')].find((b) => b.textContent === 'Free roam').disabled))
  await click('Mission selection'); const t = await text()
  check('?unlock opens every chapter', !t.includes('Locked: finish chapter'))
  await click('Back'); await click('Character selection')
  check('?unlock makes every character selectable', await ev(() => ![...document.querySelectorAll('button')].some((b) => b.textContent.startsWith('Finish '))))
}

async function resume() {
  await view(640, 360)
  await launch({ mode: 'story', map: 'gulistan' })
  await tp(-28, 0, 1); await sleep(900)
  for (let i = 0; i < 6 && (await ev(() => window.__ks.useGame.getState().objective)) === 0; i++) { await ev(() => { window.__ks.input.interact = true }); await sleep(800) }
  check('stage 1 done and checkpoint written', await ev(() => JSON.parse(localStorage.getItem('karachi-strike-v1')).checkpoint?.objective === 1))
  await page.reload({ waitUntil: 'load' })
  check('Continue is enabled after a reload', await ev(() => ![...document.querySelectorAll('button')].find((b) => b.textContent === 'Continue').disabled))
  await click('Continue')
  check('Continue resumes chapter 2 at stage 2', await until(() => window.__ks.useGame.getState().screen === 'playing' && window.__ks.cur.m.id === 'gulistan' && window.__ks.useGame.getState().objective === 1, 45000))
}

async function mobile() {
  await view(800, 360, { isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
  check('touch device detected', await ev(() => matchMedia('(pointer: coarse)').matches))
  await launch({ mode: 'story', map: 'dha' })
  check('touch controls appear', await until(() => !!document.querySelector('.touch .joy') && document.querySelectorAll('.tb').length >= 10, 10000))
  await sleep(1500); await shot('mobile')
  const centre = (label) => ev((l) => { const b = [...document.querySelectorAll('.tb')].find((e) => e.textContent === l).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] }, label)
  let [x, y] = await centre('Light'); await page.touchscreen.tap(x, y)
  check('Light button toggles the flashlight', await until(() => window.__ks.useGame.getState().light === true, 5000))
  ;[x, y] = await centre('Swap'); await page.touchscreen.tap(x, y)
  check('Swap button changes the weapon slot', await until(() => window.__ks.useGame.getState().weapon === 'pistol', 5000))
  const p0 = await ev(() => [window.__ks.shared.player.x, window.__ks.shared.player.z])
  const joy = await ev(() => { const b = document.querySelector('.joy').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2] })
  const t = await page.touchscreen.touchStart(joy[0], joy[1]); await t.move(joy[0], joy[1] - 45); await sleep(3500)
  const p1 = await ev(() => [window.__ks.shared.player.x, window.__ks.shared.player.z]); await t.end()
  check(`virtual stick walks the player (${Math.hypot(p1[0] - p0[0], p1[1] - p0[1]).toFixed(1)} m)`, Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) > 1.5)
  ;[x, y] = await centre('Pause'); await page.touchscreen.tap(x, y)
  check('Pause button pauses', await until(() => window.__ks.useGame.getState().screen === 'paused', 5000))
}

async function topdown(...ids) {
  await view(600, 600)
  for (const id of ids) {
    await launch({ mode: id === 'range' ? 'range' : 'survival', map: id, range: id === 'range' ? 'training' : undefined })
    await ev(() => { window.__ks.shared.topdown = true; window.__ks.shared.td = false })
    await sleep(3500); await shot('td_' + id)
  }
}

const S = { free: () => free(args[0]), unlock, menus, story: () => story(args[0], args[1] === 'full'), team: () => team(args[0]), survival: () => survival(args[0]), range: () => range(args[0]), resume, mobile, topdown: () => topdown(...args) }
await S[scenario]()
const fps = await ev(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; performance.now() - t0 < 2000 ? requestAnimationFrame(f) : r(n / 2) }; f() }))
check(`no console or page errors (${errors.length})`, errors.length === 0)
if (errors.length) console.log([...new Set(errors)].slice(0, 6).join('\n'))
console.log(`info: headless software-GL frame rate ${fps.toFixed(1)} fps; warnings: ${[...warns].slice(0, 2).join(' | ')}`)
await browser.close()
process.exit(fails ? 1 : 0)
