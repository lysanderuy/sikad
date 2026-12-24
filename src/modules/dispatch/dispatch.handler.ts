import { ServiceError } from '@/lib/errors'
import type { AppContext, JsonContext } from '@/lib/hono/types'
import type { Command } from './dispatch.contract'
import { dispatchService } from './dispatch.service'

export const viewHandler = (c: AppContext) => dispatchService.view(c.env, c.var.userId)

export const actHandler = (c: JsonContext<Command>) =>
  dispatchService.act(c.env, c.var.userId, c.req.valid('json'))

export const liveHandler = (c: AppContext) => {
  if (
    c.req.header('origin') !== new URL(c.req.url).origin ||
    c.req.header('upgrade')?.toLowerCase() !== 'websocket'
  )
    throw new ServiceError(400, 'Expected a WebSocket')
  return dispatchService.connect(c.env, c.req.raw)
}
