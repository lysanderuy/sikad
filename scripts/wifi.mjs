import http from 'node:http'
import { networkInterfaces } from 'node:os'
import { pathToFileURL } from 'node:url'
export function relay(req, res, socket, head, origin) {
  const remote = origin.startsWith('https:')
  const upstream = '127.0.0.1:8788'
  const path = req.url
  if (
    req.headers.host !== new URL(origin).host ||
    (req.headers.origin !== undefined && req.headers.origin !== origin) ||
    ((socket || req.method === 'POST') && req.headers.origin !== origin) ||
    !['GET', 'HEAD', 'POST'].includes(req.method) ||
    !/^\/(?:$|\?|_next\/static\/|icon-(?:192|512)\.png$|manifest.webmanifest$|sw.js$|api\/(login|logout|register|view|act|live|push)$)/.test(
      path,
    ) ||
    /%|\.\.|\\/.test(path) ||
    (socket && path !== '/api/live')
  ) {
    if (socket) return socket.destroy()
    return res.writeHead(404).end()
  }
  const headers = {}
  for (const name of [
    'host',
    'origin',
    'cookie',
    'content-type',
    'content-length',
    'user-agent',
    'accept',
    'accept-encoding',
    'sec-fetch-site',
    'sec-websocket-key',
    'sec-websocket-version',
    'sec-websocket-extensions',
  ])
    if (req.headers[name]) headers[name] = req.headers[name]
  if (remote) {
    headers.host = upstream
    if (headers.origin) headers.origin = 'http://' + upstream
    if (headers.cookie)
      headers.cookie = headers.cookie
        .split(';')
        .filter((c) => c.trim().startsWith('sikad.'))
        .join(';')
  }
  if (socket) Object.assign(headers, { connection: 'Upgrade', upgrade: 'websocket' })
  const up = http.request(
    { hostname: '127.0.0.1', port: 8788, method: req.method, path, headers },
    (reply) => {
      if (socket) {
        reply.resume()
        return socket.destroy()
      }
      if (remote) {
        reply.headers['cache-control'] = 'private, no-store'
        if (reply.headers['set-cookie'])
          reply.headers['set-cookie'] = reply.headers['set-cookie'].map((cookie) => cookie + '; Secure')
        if (reply.statusCode >= 500) {
          reply.resume()
          return res.writeHead(502).end('Sikad unavailable')
        }
      }
      res.writeHead(reply.statusCode, {
        ...reply.headers,
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'DENY',
      })
      reply.pipe(res)
    },
  )
  up.on('error', () => (socket ? socket.destroy() : res.writeHead(502).end()))
  up.on('upgrade', (reply, peer, rest) => {
    socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
        Object.entries(reply.headers)
          .map(([k, v]) => k + ': ' + v)
          .join('\r\n') +
        '\r\n\r\n',
    )
    if (rest.length) socket.write(rest)
    if (head.length) peer.write(head)
    peer.on('error', () => socket.destroy())
    socket.on('error', () => peer.destroy())
    socket.on('close', () => peer.destroy())
    peer.on('close', () => socket.destroy())
    socket.pipe(peer).pipe(socket)
  })
  req.pipe(up)
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const host = process.argv[2]
  if (
    !Object.values(networkInterfaces())
      .flat()
      .some((x) => x.address === host && x.family === 'IPv4' && !x.internal)
  )
    throw new Error('Pass the private Wi-Fi IPv4 address as the argument')
  if (!/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host))
    throw new Error('Private addresses only')
  const port = 8787

  const origin = 'http://' + host + ':' + port
  const server = http.createServer((req, res) => relay(req, res, null, null, origin))
  server.on('upgrade', (req, socket, head) => relay(req, null, socket, head, origin))
  server.listen(port, host, () => console.log('Sikad on ' + origin))
}
