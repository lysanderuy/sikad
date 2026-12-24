import type { ErrorHandler } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { ServiceError } from '@/lib/errors'
import type { AppBindings } from './types'

export const onError: ErrorHandler<AppBindings> = (err, c) => {
  if (err instanceof ServiceError) return c.json({ error: err.message }, err.status)
  if (err instanceof HTTPException) return err.getResponse()
  console.error(err)
  return c.text('Internal Server Error', 500)
}
