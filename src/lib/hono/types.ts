import type { Context } from 'hono'

export type AppBindings = { Bindings: CloudflareEnv; Variables: { userId: string } }
export type AppContext = Context<AppBindings>
export type JsonContext<T> = Context<AppBindings, string, { in: { json: unknown }; out: { json: T } }>
