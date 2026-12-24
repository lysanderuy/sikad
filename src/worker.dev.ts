import { api } from '@/api'
import { publicRequest } from '@/lib/hono/public-request'

export { Terminal } from '@/modules/dispatch/dispatch.terminal'

const worker: ExportedHandler<CloudflareEnv> = {
  fetch: (request, env, ctx) =>
    api.fetch(publicRequest(request, request.headers.get('x-forwarded-host')), env, ctx),
}
export default worker
