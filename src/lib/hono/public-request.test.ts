import { expect, it } from 'vitest'
import { publicRequest } from './public-request'

it('restores the address and body the browser sent behind a proxy', async () => {
  const request = new Request('https://localhost/api/act?x=1', {
    method: 'POST',
    headers: { 'x-forwarded-proto': 'http', origin: 'http://192.168.1.50:8787' },
    body: '{"ok":true}',
  })
  const result = publicRequest(request, '192.168.1.50:8787')
  expect(result.url).toBe('http://192.168.1.50:8787/api/act?x=1')
  expect(result.method).toBe('POST')
  expect(result.headers.get('origin')).toBe('http://192.168.1.50:8787')
  expect(await result.json()).toEqual({ ok: true })
})
it('keeps the original address when nothing was forwarded', () => {
  expect(publicRequest(new Request('http://127.0.0.1:8789/api/view'), null).url).toBe(
    'http://127.0.0.1:8789/api/view',
  )
})
