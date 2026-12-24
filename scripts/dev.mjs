import { spawn, spawnSync } from 'node:child_process'

const api = 'http://127.0.0.1:8789'
const run = (args) =>
  spawn(process.execPath, args, {
    stdio: 'inherit',
    env: { ...process.env, SIKAD_DEV_API: api },
  })
const children = [
  run([
    'node_modules/wrangler/bin/wrangler.js',
    'dev',
    'src/worker.dev.ts',
    '--local',
    '--ip',
    '127.0.0.1',
    '--port',
    '8789',
    '--assets',
    'public',
    ...process.argv.slice(2),
  ]),
  run(['node_modules/next/dist/bin/next', 'dev', '--hostname', '127.0.0.1', '--port', '8788']),
]
let stopping = false
const stop = (code) => {
  if (stopping) return
  stopping = true
  for (const child of children) {
    if (process.platform === 'win32')
      spawnSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
    else child.kill()
  }
  process.exit(code)
}
for (const child of children) child.on('exit', (code) => stop(code ?? 1))
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => stop(0))
