import { createECDH, randomBytes } from 'node:crypto'
import { existsSync, writeFileSync } from 'node:fs'
if (!existsSync('.dev.vars')) {
  const ecdh = createECDH('prime256v1')
  const pub = ecdh.generateKeys().toString('base64url')
  const secret = ecdh.getPrivateKey().toString('base64url')
  writeFileSync(
    '.dev.vars',
    [
      'AUTH_SECRET=' + randomBytes(32).toString('hex'),
      'VAPID_PUBLIC=' + pub,
      'VAPID_PRIVATE=' + secret,
    ].join('\n') + '\n',
    { flag: 'wx' },
  )
}
