import { spawn } from 'node:child_process'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import http from 'node:http'
import { relay } from './wifi.mjs'

const pass = randomBytes(9).toString('base64url')
const cookie = '__Host-sikad-preview=' + randomBytes(32).toString('hex')
let origin
function allowed(req) {
  return (
    origin && req.headers.host === new URL(origin).host && req.headers['x-forwarded-proto'] === 'https'
  )
}
function unlocked(req) {
  return req.headers.cookie?.split(';').some((c) => c.trim() === cookie)
}
function gate(res, failed = false) {
  res.writeHead(failed ? 403 : 200, {
    'content-type': 'text/html; charset=utf-8',
    'content-security-policy':
      "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
  })
  res.end(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sikad preview</title>
<style>body{font:16px system-ui;background:#faf9f5;color:#234732;margin:0}main{max-width:360px;padding:12vh 24px;margin:auto}h1{letter-spacing:-1.5px}input,button{box-sizing:border-box;width:100%;border:1px solid #bccbc1;border-radius:9px;font:inherit;padding:14px;margin:8px 0 14px}button{background:#285c43;color:white;font-weight:bold}p{color:#9b4026}</style>
<main><h1>Sikad</h1><form method="post" action="/unlock"><label>Preview password<input name="pass" type="password" autocomplete="current-password" required maxlength="64"></label>${failed ? '<p>Incorrect password</p>' : ''}<button>Open Sikad</button></form></main></html>`)
}
const server = http.createServer((req, res) => {
  res.setHeader('cache-control', 'private, no-store')
  res.setHeader('referrer-policy', 'same-origin')
  if (!allowed(req)) return res.writeHead(403).end()
  if (req.method === 'POST' && req.url === '/unlock' && req.headers.origin === origin) {
    let data = ''
    req.setEncoding('utf8')
    req.on('data', (part) => {
      data += part
      if (data.length > 256) req.destroy()
    })
    req.on('end', () => {
      const input = Buffer.from(new URLSearchParams(data).get('pass') ?? '')
      if (input.length !== pass.length || !timingSafeEqual(input, Buffer.from(pass)))
        return gate(res, true)
      res.writeHead(303, {
        'set-cookie': cookie + '; Path=/; HttpOnly; Secure; SameSite=Lax',
        location: '/',
      })
      res.end()
    })
    return
  }
  if (!unlocked(req)) {
    if (req.method === 'GET' && req.url === '/') return gate(res)
    return res.writeHead(403).end()
  }
  relay(req, res, null, null, origin)
})
server.on('upgrade', (req, socket, head) => {
  if (!allowed(req) || !unlocked(req)) return socket.destroy()
  relay(req, null, socket, head, origin)
})
server.listen(0, '127.0.0.1', () => {
  const tunnel = spawn(
    'cloudflared',
    [
      'tunnel',
      '--no-autoupdate',
      '--protocol',
      'http2',
      '--url',
      'http://127.0.0.1:' + server.address().port,
    ],
    { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] },
  )
  let log = ''
  function receive(chunk) {
    process.stderr.write(chunk)
    if (origin) return
    log = (log + chunk.toString()).slice(-4096)
    const match = log.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/)
    if (match) {
      origin = match[0]
      console.log(JSON.stringify({ origin, pass }))
    }
  }
  tunnel.stderr.on('data', receive)
  tunnel.stdout.on('data', receive)
  tunnel.on('exit', (code) => process.exit(code ?? 1))
  process.on('exit', () => tunnel.kill())
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => process.exit(0))
})
