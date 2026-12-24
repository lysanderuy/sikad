export function publicRequest(request: Request, host: string | null) {
  const url = new URL(request.url)
  const protocol = request.headers.get('x-forwarded-proto') ?? url.protocol.slice(0, -1)
  const target = new URL(url.pathname + url.search, `${protocol}://${host ?? url.host}`)
  return new Request(target, {
    method: request.method,
    headers: request.headers,
    body: request.body,
    redirect: 'manual',
    ...(request.body && { duplex: 'half' }),
  })
}
