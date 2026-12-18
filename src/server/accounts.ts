import { hashPassword } from 'better-auth/crypto'
import type { Enrollment } from '../contract'
import type { Subscription } from './push'

export async function createAccount(
  db: D1Database,
  name: string,
  email: string,
  password: string,
  enrollment: Enrollment,
) {
  const id = crypto.randomUUID()
  const now = Date.now()
  const hash = await hashPassword(password)
  try {
    await db.batch([
      db
        .prepare('INSERT INTO user(id,name,email,created_at,updated_at) VALUES (?,?,?,?,?)')
        .bind(id, name, email, now, now),
      db
        .prepare(
          "INSERT INTO account(id,account_id,provider_id,user_id,password,created_at,updated_at) VALUES (?,?,'credential',?,?,?,?)",
        )
        .bind(crypto.randomUUID(), id, id, hash, now, now),
      db.prepare('INSERT INTO roster VALUES (?,?)').bind(id, JSON.stringify(enrollment)),
    ])
    return id
  } catch (error) {
    if (error instanceof Error && error.message.includes('UNIQUE constraint failed: user.email'))
      return null
    throw error
  }
}
export async function saveSubscription(
  db: D1Database,
  userId: string,
  data: Subscription | { remove: string },
) {
  if ('remove' in data)
    await db
      .prepare('DELETE FROM subscriptions WHERE endpoint=? AND user_id=?')
      .bind(data.remove, userId)
      .run()
  else
    await db
      .prepare('INSERT OR REPLACE INTO subscriptions VALUES (?,?,?)')
      .bind(data.endpoint, userId, JSON.stringify(data))
      .run()
}
