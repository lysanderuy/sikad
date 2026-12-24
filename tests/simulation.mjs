import { chromium } from 'playwright'
import { hashPassword } from 'better-auth/crypto'
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  statSync,
  writeFileSync,
  createWriteStream,
} from 'node:fs'
import { resolve } from 'node:path'
import { createServer } from 'node:net'
import { setTimeout as delay } from 'node:timers/promises'
import { initial, enroll, apply } from '../src/modules/dispatch/dispatch.rules.ts'

const residents = [
  'Ana Reyes',
  'Leo Cruz',
  'Liza Domingo',
  'Jose Dela Cruz',
  'Connie Torres',
  'Rafael Tan',
  'Elena Villanueva',
  'Francis Lim',
  'Mari Mendoza',
  'Carlos Flores',
  'Mika Ramos',
  'Tom Garcia',
  'Dario Santos',
  'Claire Mercado',
  'Noel Uy',
]
const drivers = ['Jun Santos', 'Ben Garcia', 'Mia Ramos', 'Lito Rivera', 'Cora Robles']
const owners = residents.map((n) => n.split(' ')[0].toLowerCase())
const fleet = drivers.map((n) => n.split(' ')[0].toLowerCase())
const password = randomBytes(18).toString('base64url')
const accounts = [...owners, ...fleet, 'admin']
mkdirSync('.local', { recursive: true })
const dir = mkdtempSync(resolve('.local', 'pilot-'))
const stateDir = resolve(dir, 'state')
const wrangler = 'node_modules/wrangler/bin/wrangler.js'
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false' }
const silent = { windowsHide: true, env, stdio: ['ignore', 'pipe', 'pipe'] }
const now = Date.now()
const state = initial()
const quote = (value) => "'" + String(value).replaceAll("'", "''") + "'"
async function seed() {
  const queries = []
  const hash = await hashPassword(password)
  for (const [i, name] of [...residents, ...drivers, 'Luz Flores'].entries()) {
    const id = accounts[i],
      email = id + '@sikad.test'
    const role = id === 'admin' ? 'admin' : fleet.includes(id) ? 'driver' : 'homeowner'
    const data = {
      role,
      approved: true,
      vehicle: role === 'driver' ? ['014', '021', '008', '006', '017'][fleet.indexOf(id)] : '',
      address: {
        block: String(12 + i),
        lot: String(8 + i),
        phase: String((i % 3) + 1),
        landmark: ['Blue gate', 'Mango tree', 'Corner lot'][i % 3],
      },
    }
    enroll(state, { id, name, email }, data)
    queries.push(
      'INSERT INTO user(id,name,email,email_verified,created_at,updated_at) VALUES (' +
        [id, name, email, 1, now, now].map(quote).join(',') +
        ');',
      'INSERT INTO account(id,account_id,provider_id,user_id,password,created_at,updated_at) VALUES (' +
        [id, id, 'credential', id, hash, now, now].map(quote).join(',') +
        ');',
      'INSERT INTO roster VALUES (' + quote(id) + ',' + quote(JSON.stringify(data)) + ');',
    )
  }
  for (let n = 0; n < 140; n++) {
    const t = now - (14 - Math.floor(n / 10)) * 86400000 + (n % 10) * 1800000
    const who = owners[n % owners.length],
      driver = fleet[n % fleet.length]
    apply(state, driver, { type: 'online', value: true }, t)
    apply(state, who, { type: 'request', destination: n % 4 ? 'Main Gate' : 'Sari-sari store' }, t + 1)
    const { id } = state.rides.at(-1).ride
    if (n % 10 === 0) apply(state, who, { type: 'ride', id, step: 'cancel' }, t + 8000)
    else
      for (const [step, offset] of [
        ['accept', 6000],
        ['arrive', 126000],
        ['start', 144000],
        ['complete', 360000],
      ])
        apply(state, driver, { type: 'ride', id, step }, t + offset)
    apply(state, driver, { type: 'online', value: false }, t + 361000)
  }
  assert.equal(state.rides.filter((e) => e.ride.stage === 'completed').length, 126)
  queries.push('INSERT INTO terminal(id,data) VALUES (1,' + quote(JSON.stringify(state)) + ');')
  const sql = resolve(dir, 'fixtures.sql')
  writeFileSync(sql, queries.join('\n'))
  for (const args of [
    ['migrations', 'apply', 'sikad-db'],
    ['execute', 'sikad-db', '--file', sql],
  ]) {
    execFileSync(
      process.execPath,
      [wrangler, 'd1', ...args, '--local', '--persist-to', stateDir],
      silent,
    )
  }
  console.log(
    'Isolated fixtures ready: 15 homeowners, 5 drivers, 1 admin, 126 completed and 14 cancelled rides.',
  )
}
async function freePort() {
  const socket = createServer()
  await new Promise((ok, fail) => socket.once('error', fail).listen(0, '127.0.0.1', ok))
  const port = socket.address().port
  await new Promise((ok) => socket.close(ok))
  return port
}
const port = await freePort()
const origin = 'http://127.0.0.1:' + port
const errors = []
const pages = []
const button = (p, name) => p.getByRole('button', { name })
const api = async (p) => {
  const response = await p.request.get(origin + '/api/view')
  assert.equal(response.status(), 200)
  return response.json()
}
async function pageFor(browser, id, width = 390) {
  const page = await browser.newPage({
    viewport: { width, height: 800 },
    isMobile: true,
    hasTouch: true,
  })
  page.setDefaultTimeout(12000)
  pages.push(page)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 500) errors.push(r.status() + ' ' + r.url())
  })
  await page.goto(origin)
  if (id) {
    await page.getByLabel('Email').fill(id + '@sikad.test')
    await page.getByLabel('Password').fill(password)
    await button(page, 'Sign in').click()
    await button(page, 'Sikad home').waitFor()
  }
  return page
}
async function capture(page, label) {
  assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'Overflow: ' + label,
  )
  await page.screenshot({ path: resolve(dir, label + '.png'), fullPage: true })
}
async function waitForServer(child) {
  for (let i = 0; i < 60; i++) {
    if (child.exitCode !== null) throw Error('QA Worker exited. See ' + dir)
    try {
      const r = await fetch(origin + '/api/view', { signal: AbortSignal.timeout(2000) })
      if (r.status === 401) return
    } catch {}
    await delay(500)
  }
  throw Error('No response from isolated Worker')
}
async function runPilot() {
  const child = spawn(process.execPath, [resolve('tests/pilot.mjs'), origin], {
    cwd: dir,
    windowsHide: true,
    env: { ...process.env, SIKAD_DEMO_PASSWORD: password },
    stdio: 'inherit',
  })
  await new Promise((ok, fail) =>
    child
      .once('error', fail)
      .once('exit', (code) => (code === 0 ? ok() : fail(Error('Base pilot failed')))),
  )
}
async function simulation(browser) {
  const admin = await pageFor(browser, 'admin', 320)
  const baseline = await api(admin)
  assert.equal(baseline.users.length, 21)
  assert.equal(baseline.history.length, 143)
  await admin.getByText('Mga account', { exact: true }).click()
  await capture(admin, 'accounts')
  await admin.getByText('Mga account', { exact: true }).click()
  const newUser = await pageFor(browser, null, 360)
  await button(newUser, 'Create account').click()
  for (const [label, value] of Object.entries({
    Name: 'Nina Perez',
    Block: '35',
    Lot: '19',
    Phase: '2',
    Email: 'nina@sikad.test',
    Password: password,
  }))
    await newUser.getByLabel(label, { exact: true }).fill(value)
  await button(newUser, 'Request approval').click()
  await newUser.getByText('Hintay lang tayo.').waitFor()
  const pending = await api(newUser)
  assert.equal(pending.me.approved, false)
  assert.equal(pending.drivers.length, 0)
  await button(admin, 'Approve').waitFor()
  await capture(admin, 'approval')
  await button(admin, 'Approve').click()
  await button(newUser, 'Pasundo').waitFor()
  await button(newUser, 'Iba pa').click()
  await newUser.getByLabel('Ibang babaan').fill('Palengke')
  await button(newUser, 'Pasundo').click()
  await newUser.getByText(/Walang online na driver/).waitFor()
  await capture(newUser, 'waiting')
  await admin.getByText(/Nina Perez.*Palengke/).waitFor()
  admin.on('dialog', (d) => d.accept())
  await button(admin, 'Cancel').click()
  await button(newUser, 'Pasundo').waitFor()
  await admin.getByText('Mga account', { exact: true }).click()
  await admin
    .getByText('Nina Perez', { exact: true })
    .locator('../..')
    .getByRole('button', { name: 'Suspend' })
    .click()
  await newUser.getByText('Account suspended').waitFor()
  assert.equal((await api(newUser)).history.length, 0)
  await button(admin, 'Restore').waitFor()
  assert.equal(await button(admin, 'Approve').count(), 0)
  await capture(newUser, 'suspended')
  await button(admin, 'Restore').click()
  await button(newUser, 'Mga biyahe').click()
  await newUser.getByText(/Walang driver/).waitFor()
  await capture(newUser, 'restored-history')
  await newUser.close()
  await admin.getByText('Mga account', { exact: true }).click()
  console.log(
    'Registration, pending isolation, approval, custom destination, no-driver wait, recovery, suspension and restoration passed',
  )
  const ana = await pageFor(browser, 'ana', 390),
    jun = await pageFor(browser, 'jun', 360),
    ben = await pageFor(browser, 'ben', 430)
  await button(jun, 'Sumali sa pila').click()
  await button(jun, 'Mag-offline').waitFor()
  await button(jun, 'May walk-in na pasahero').click()
  await button(jun, 'Tapusin ang walk-in').waitFor()
  await button(ben, 'Sumali sa pila').click()
  await button(ana, /Pila.*1 available/).click()
  await ana.getByText('On trip', { exact: true }).waitFor()
  await capture(ana, 'walk-in')
  await button(ana, 'Back').click()
  await button(ana, 'Pasundo').click()
  await button(ben, 'Pass muna').click()
  await ana.getByText(/sa naghihintay/).waitFor()
  await button(jun, 'Tapusin ang walk-in').click()
  await button(jun, 'Tanggapin').click()
  await ana.getByText('Paparating na si Jun').waitFor()
  await ana.context().setOffline(true)
  await button(jun, 'Nandito na ako').click()
  await button(jun, 'Simulan ang biyahe').waitFor()
  await ana.context().setOffline(false)
  await ana.getByText('Nandito na si Jun').waitFor({ timeout: 20000 })
  await capture(ana, 'reconnected')
  await button(jun, 'Simulan ang biyahe').click()
  await button(jun, 'Tapusin ang biyahe').click()
  await button(ana, 'Pasundo').waitFor()
  await button(ana, 'Mga biyahe').click()
  await ana.getByText('Tapos na', { exact: true }).first().waitFor()
  await capture(ana, 'history')
  await button(ana, 'Back').click()
  for (const p of [jun, ben]) {
    await button(p, 'Mag-offline').click()
    await button(p, 'Sumali sa pila').waitFor()
  }
  console.log(
    'Walk-in, deliberate pass, reassignment, network loss, reconnect without reload and ride history passed',
  )
  await rush(browser, admin, ana, jun, ben)
}
async function rush(browser, admin, ana, jun, ben) {
  const clients = new Map([
    ['ana', ana.request],
    ['jun', jun.request],
    ['ben', ben.request],
  ])
  const extra = []
  const send = async (id, action) => {
    const res = await clients.get(id).post(origin + '/api/act', {
      headers: { origin },
      data: { action, key: randomBytes(16).toString('hex') },
    })
    assert.equal(res.status(), 200, id + ' ' + JSON.stringify(action) + ' ' + res.status())
    return res.json()
  }
  try {
    for (const id of [...fleet, ...owners]) {
      if (clients.has(id)) continue
      const ctx = await browser.newContext()
      extra.push(ctx)
      const login = await ctx.request.post(origin + '/api/login', {
        headers: { origin },
        data: { email: id + '@sikad.test', password },
      })
      assert.equal(login.status(), 200)
      clients.set(id, ctx.request)
    }
    for (const id of fleet) await send(id, { type: 'online', value: true })
    await button(ana, /Pila.*5 available/).waitFor()
    const before = await api(admin)
    assert.equal(before.rides.length, 0)
    const start = Date.now()
    await Promise.all(owners.map((id) => send(id, { type: 'request', destination: 'Main Gate' })))
    const initial = (await api(admin)).rides
    assert.equal(initial.length, 15)
    assert.equal(new Set(initial.map((r) => r.residentId)).size, 15)
    assert.equal(new Set(initial.map((r) => r.id)).size, 15)
    console.log('15 requests recorded in ' + (Date.now() - start) + 'ms')
    for (let i = 0; i < 3; i++) {
      const rides = (await api(admin)).rides
      assert.deepEqual(
        rides.map((r) => r.id),
        initial.slice(i * 5).map((r) => r.id),
      )
      const offered = rides.filter((r) => r.stage === 'offered')
      assert.equal(offered.length, 5)
      assert.equal(new Set(offered.map((r) => r.driverId)).size, 5)
      assert.deepEqual(
        offered.map((r) => r.id),
        rides.slice(0, 5).map((r) => r.id),
      )
      assert.deepEqual(
        rides.slice(5).map((r) => r.position),
        Array.from({ length: 10 - i * 5 }, (_, n) => n + 1),
      )
      if (i === 0) {
        assert.deepEqual(
          offered.map((r) => r.driverId),
          fleet,
        )
        await admin.getByRole('button', { name: 'Cancel', exact: true }).nth(14).waitFor()
        await capture(admin, 'rush')
      }
      for (const step of ['accept', 'arrive', 'start', 'complete']) {
        const results = await Promise.all(
          offered.map((r) => send(r.driverId, { type: 'ride', id: r.id, step })),
        )
        if (step === 'accept')
          for (const [j, result] of results.entries())
            assert.equal(result.active.residentId, offered[j].residentId)
      }
    }
    const after = await api(admin)
    assert.equal(after.rides.length, 0)
    const completed = after.history.slice(before.history.length)
    assert.equal(completed.length, 15)
    assert(completed.every((r) => r.stage === 'completed'))
    for (const id of owners) {
      const v = await (await clients.get(id).get(origin + '/api/view')).json()
      assert.equal(v.active, null)
      assert.equal(v.history.at(-1).id, initial.find((r) => r.residentId === id).id)
      assert(v.history.every((h) => h.residentName === v.me.name))
      assert.equal(v.users.length, 0)
    }
    console.log(
      'Rush passed: all 15 completed in FIFO batches of 5, no duplicate drivers, no stranded rides and isolated histories.',
    )
  } finally {
    await Promise.all(extra.map((ctx) => ctx.close()))
  }
}
const built = '.open-next/server-functions/default/handler.mjs'
const sources = [
  'package.json',
  'pnpm-lock.yaml',
  'next.config.ts',
  'open-next.config.ts',
  'postcss.config.mjs',
  ...['src', 'public'].flatMap((folder) => [
    folder,
    ...readdirSync(folder, { recursive: true }).map((name) => resolve(folder, name)),
  ]),
].filter((name) => !name.endsWith('.test.ts'))
assert(existsSync(built), 'Run pnpm run build:worker before the simulation')
assert(
  sources.every((name) => statSync(name).mtimeMs <= statSync(built).mtimeMs),
  'The build is older than the source. Run pnpm run build:worker again',
)
console.log('QA results:', dir)
await seed()
const log = createWriteStream(resolve(dir, 'worker.log'))
const server = spawn(
  process.execPath,
  [
    wrangler,
    'dev',
    '--local',
    '--ip',
    '127.0.0.1',
    '--port',
    String(port),
    '--inspector-port',
    String(await freePort()),
    '--persist-to',
    stateDir,
  ],
  silent,
)
server.stdout.pipe(log, { end: false })
server.stderr.pipe(log, { end: false })
let browser
try {
  await waitForServer(server)
  await runPilot()
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  await simulation(browser)
  assert.deepEqual(errors, [])
  console.log('Simulation passed')
} catch (error) {
  for (const [i, p] of pages.entries())
    if (!p.isClosed())
      await p.screenshot({ path: resolve(dir, 'failure-' + i + '.png'), timeout: 3000 }).catch(() => {})
  throw error
} finally {
  await browser?.close()
  if (server.exitCode === null) {
    if (process.platform === 'win32')
      execFileSync('taskkill.exe', ['/PID', String(server.pid), '/T', '/F'], silent)
    else server.kill()
  }
  log.end()
}
