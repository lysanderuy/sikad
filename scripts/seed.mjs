import { hashPassword } from 'better-auth/crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
const now = Date.now()
const sql = []
const fixtures = [
  ['ana', 'Ana Reyes', 'homeowner', ''],
  ['leo', 'Leo Cruz', 'homeowner', ''],
  ['jun', 'Jun Santos', 'driver', '014'],
  ['ben', 'Ben Garcia', 'driver', '021'],
  ['mia', 'Mia Ramos', 'driver', '008'],
  ['admin', 'Luz Flores', 'admin', ''],
]
const password = 'Sikad-' + randomBytes(5).toString('hex')
for (const [id, name, role, vehicle] of fixtures) {
  const enrollment = JSON.stringify({
    role,
    vehicle,
    approved: true,
    address: {
      block: id === 'ana' ? '12' : '3',
      lot: id === 'ana' ? '8' : '14',
      phase: '2',
      landmark: '',
    },
  })
  const hash = await hashPassword(password)
  sql.push(`INSERT OR IGNORE INTO user VALUES ('${id}','${name}','${id}@sikad.test',1,NULL,${now},${now});
 INSERT OR IGNORE INTO account(id,account_id,provider_id,user_id,password,created_at,updated_at) VALUES ('${id}','${id}','credential','${id}','${hash}',${now},${now});
 INSERT OR IGNORE INTO roster VALUES ('${id}','${enrollment}');`)
}
mkdirSync('.local', { recursive: true })
writeFileSync('.local/seed.sql', sql.join('\n'))
execFileSync(
  process.execPath,
  [
    'node_modules/wrangler/bin/wrangler.js',
    'd1',
    'execute',
    'sikad-db',
    '--local',
    '--file',
    '.local/seed.sql',
  ],
  { stdio: 'inherit' },
)
console.log('New demo accounts only:', password)
