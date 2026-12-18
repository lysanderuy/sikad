import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
const origin = process.argv[2] ?? 'http://127.0.0.1:8788'
const password = process.env.SIKAD_DEMO_PASSWORD
if (!password) throw new Error('Set SIKAD_DEMO_PASSWORD to the password printed during the first seed.')
const browser = await chromium.launch({ channel: 'chrome', headless: true })
mkdirSync('.local', { recursive: true })
const errors = []
const pages = []
const snapshots = async (p, name) => p.screenshot({ path: '.local/' + name + '.png', fullPage: true })
const button = (p, name) => p.getByRole('button', { name })
async function session(name, width) {
  const p = await browser.newPage({ viewport: { width, height: 800 }, isMobile: true, hasTouch: true })
  pages.push(p)
  p.setDefaultTimeout(10000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('websocket', (ws) => ws.on('socketerror', (message) => errors.push(message)))
  await p.goto(origin)
  await p.getByLabel('Email').fill(name + '@sikad.test')
  await p.getByLabel('Password').fill(password)
  await button(p, 'Sign in').click()
  await button(p, 'Sikad home').waitFor()
  return p
}
const view = async (p) => (await p.request.get(origin + '/api/view')).json()
const act = async (p, action, key = randomBytes(16).toString('hex')) =>
  p.request.post(origin + '/api/act', { headers: { origin }, data: { action, key } })
async function widthCheck(p) {
  for (const width of [320, 360, 390, 430, 768, 1280]) {
    await p.setViewportSize({ width, height: width === 320 ? 640 : 840 })
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    assert.equal(overflow, false, 'overflow at ' + width)
  }
  await p.setViewportSize({ width: 390, height: 844 })
}
try {
  const ana = await session('ana', 390),
    jun = await session('jun', 320),
    ben = await session('ben', 430),
    admin = await session('admin', 390)
  assert.equal((await view(admin)).rides.length, 0, 'Use idle demo accounts')
  await widthCheck(ana)
  await widthCheck(jun)
  await widthCheck(admin)
  console.log('roles and phone widths passed')
  await button(ana, /Edit/).click()
  await ana.getByLabel('Block', { exact: true }).fill('12')
  await button(ana, 'Save sakayan').click()
  await ana.getByRole('dialog').waitFor({ state: 'hidden' })
  await button(jun, 'Sumali sa pila').click()
  await button(jun, 'Mag-offline').waitFor()
  await button(ben, 'Sumali sa pila').click()
  await button(ana, /Pila.*2 available/).waitFor({ timeout: 6000 })
  await snapshots(ana, 'home')
  await button(jun, 'Mga biyahe').click()
  await jun.setViewportSize({ width: 320, height: 640 })
  await button(ana, 'Pasundo').click()
  await button(jun, 'Tanggapin').waitFor({ timeout: 6000 })
  await snapshots(jun, 'offer')
  await widthCheck(jun)
  assert.equal((await view(ben)).active, null)
  const id = (await view(ana)).active.id
  assert.equal((await act(ben, { type: 'ride', id, step: 'accept' })).status(), 409)
  await button(jun, 'Tanggapin').click()
  await ana.getByText('Paparating na si Jun').waitFor()
  await ana.reload()
  await ana.getByText('Paparating na si Jun').waitFor()
  await snapshots(ana, 'accepted')
  await button(jun, 'Nandito na ako').click()
  await ana.getByText('Nandito na si Jun').waitFor()
  await button(jun, 'Simulan ang biyahe').click()
  await ana.getByText('Nasa biyahe').waitFor()
  await button(jun, 'Tapusin ang biyahe').click()
  await button(ana, 'Pasundo').waitFor()
  assert.equal((await view(jun)).history.at(-1).address, undefined)
  console.log('live pickup, reload, arrival, completion and privacy passed')
  await button(ben, 'Account').click()
  await button(jun, /Pila/).click()
  const request = { type: 'request', destination: 'Main Gate' }
  const both = await Promise.all([act(ana, request), act(ana, request)])
  assert.deepEqual(both.map((r) => r.status()).sort(), [200, 409])
  await button(ben, 'Tanggapin').waitFor()
  const start = Date.now()
  await button(jun, 'Tanggapin').waitFor({ timeout: 39000 })
  const elapsed = Date.now() - start
  assert(elapsed > 24000 && elapsed < 39000)
  console.log('timeout reassigned in', elapsed, 'ms')
  const next = (await view(jun)).active
  const claim = { type: 'ride', id: next.id, step: 'accept' }
  const claims = await Promise.all([act(jun, claim), act(jun, claim)])
  assert.deepEqual(claims.map((r) => r.status()).sort(), [200, 409])
  assert.equal((await act(ana, { type: 'ride', id: next.id, step: 'cancel' })).status(), 200)
  await act(jun, { type: 'online', value: false })
  const key = randomBytes(16).toString('hex')
  await act(ana, request, key)
  const pending = (await view(ana)).active
  assert.equal(pending.position, 1)
  assert.equal((await act(jun, { type: 'ride', id: pending.id, step: 'recover' })).status(), 409)
  assert.equal((await act(admin, { type: 'ride', id: pending.id, step: 'recover' })).status(), 200)
  await act(ana, request, key)
  assert.equal((await view(ana)).active, null)
  console.log('races, cancellation, role isolation, admin recovery and receipt replay passed')
  await button(ana, 'Account').click()
  await button(ana, 'Sign out').click()
  await button(ana, 'Sign in').waitFor()
  assert.equal((await ana.request.get(origin + '/api/view')).status(), 401)
  assert.deepEqual(errors, [])
  console.log('pilot passed')
} catch (err) {
  for (const p of pages)
    console.log(
      (
        await p
          .locator('body')
          .innerText()
          .catch(() => '')
      ).slice(0, 380),
    )
  console.log(errors)
  throw err
} finally {
  await browser.close()
}
