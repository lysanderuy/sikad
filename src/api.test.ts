import { describe, expect, it, vi } from 'vitest'
import { api } from './api'

const origin = 'http://localhost'
const env = { AUTH_SECRET: 'synthetic-test-secret-of-at-least-32-characters' } as CloudflareEnv
const json = { origin, 'content-type': 'application/json' }
const post = (path: string, body: BodyInit, headers: Record<string, string> = json) =>
  api.request(origin + '/api' + path, { method: 'POST', headers, body, duplex: 'half' } as RequestInit, env)

describe('API requests', () => {
  it.each([
    ['GET', '/view'],
    ['POST', '/act'],
    ['GET', '/live'],
    ['GET', '/push'],
    ['POST', '/push'],
  ])('requires a session for %s %s', async (method, path) => {
    const res = await (method === 'GET'
      ? api.request(origin + '/api' + path, {}, env)
      : post(path, '{"invalid":true}'))
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Sign in' })
  })
  it('rejects a large body by its declared size without reading it', async () => {
    const pull = vi.fn()
    const body = new ReadableStream({ pull }, { highWaterMark: 0 })
    const res = await post('/login', body, { ...json, 'content-length': '16385' })
    expect(res.status).toBe(413)
    expect(pull).not.toHaveBeenCalled()
  })
  it('stops reading a large body that declares no size', async () => {
    let chunks = 0
    const body = new ReadableStream({
      pull(controller) {
        chunks++
        if (chunks > 1000) controller.close()
        else controller.enqueue(new Uint8Array(1024))
      },
    })
    expect((await post('/login', body)).status).toBe(413)
    expect(chunks).toBeLessThan(25)
  })
  it.each([
    ['another origin', { ...json, origin: 'https://evil.test' }],
    ['no origin', { 'content-type': 'application/json' }],
    ['a form content type', { origin, 'content-type': 'text/plain' }],
  ])('rejects a POST with %s', async (_, headers) => {
    expect((await post('/login', '{}', headers)).status).toBe(403)
  })
  it('rejects a public host', async () => {
    expect((await api.request('https://sikad.test/api/view', {}, env)).status).toBe(403)
  })
  it('rejects invalid login details', async () => {
    const res = await post('/login', 'not json')
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Check your email and password.' })
  })
  it('keeps responses out of caches, including those built outside Hono', async () => {
    const res = await post('/logout', '{}')
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(res.headers.get('set-cookie')).toContain('sikad')
  })
})
