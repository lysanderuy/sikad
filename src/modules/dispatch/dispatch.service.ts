import type { Command } from './dispatch.contract'

const terminal = (env: CloudflareEnv) => env.TERMINAL.getByName('village')
const send = (env: CloudflareEnv, path: string, body: object) =>
  terminal(env).fetch('https://terminal' + path, { method: 'POST', body: JSON.stringify(body) })

export const dispatchService = {
  view: (env: CloudflareEnv, id: string) => send(env, '/', { id }),
  act: (env: CloudflareEnv, id: string, command: Command) => send(env, '/', { id, ...command }),
  connect: (env: CloudflareEnv, request: Request) => terminal(env).fetch(request),
  leaveShift: async (env: CloudflareEnv, id: string) => (await send(env, '/logout', { id })).ok,
  allowAttempt: async (env: CloudflareEnv, key: string) => (await send(env, '/limit', { key })).ok,
}
