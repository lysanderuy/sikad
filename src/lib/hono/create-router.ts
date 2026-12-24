import { Hono } from 'hono'
import type { AppBindings } from './types'

export const createRouter = () => new Hono<AppBindings>()
