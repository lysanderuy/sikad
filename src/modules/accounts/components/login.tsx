import { useState } from 'react'
import { Scene, Sprite } from '@/components/shared/art'
import type { RegistrationInput } from '../accounts.validator'
import { useAccounts } from '../use-accounts'

export function Login({ done }: { done: () => void }) {
  const { login, register: createAccount } = useAccounts()
  const [signup, register] = useState(false)
  const [driver, setDriver] = useState(false)
  const [error, fail] = useState('')
  const [pending, setPending] = useState(false)
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    setPending(true)
    fail('')
    try {
      const values = { vehicle: '', block: '', lot: '', phase: '', ...fields } as RegistrationInput
      await (signup ? createAccount(values) : login(values))
      done()
    } catch (err) {
      fail((err as Error).message)
    } finally {
      setPending(false)
    }
  }
  return (
    <main className="auth">
      <div className="wordmark">
        <Sprite kind="vehicle" size={50} />
        Sikad
      </div>
      {!signup && (
        <div className="illustration">
          <Scene state="terminal" count={2} />
        </div>
      )}
      <h1>{signup ? 'Create account' : 'Sign in'}</h1>
      <form onSubmit={submit}>
        {signup && (
          <>
            <label>
              Name
              <input autoComplete="name" required name="name" maxLength={64} />
            </label>
            <label>
              Account type
              <select
                name="role"
                value={driver ? 'driver' : 'homeowner'}
                onChange={(e) => setDriver(e.target.value === 'driver')}
              >
                <option value="homeowner">Homeowner</option>
                <option value="driver">Driver</option>
              </select>
            </label>
            {driver ? (
              <label>
                Trisikad number
                <input required name="vehicle" maxLength={12} />
              </label>
            ) : (
              <div className="fields">
                {['Block', 'Lot', 'Phase'].map((key) => (
                  <label key={key}>
                    {key}
                    <input name={key.toLowerCase()} required={key !== 'Phase'} maxLength={64} />
                  </label>
                ))}
              </div>
            )}
          </>
        )}
        <label>
          Email
          <input
            required
            type="email"
            name="email"
            autoCapitalize="none"
            autoComplete="username"
            maxLength={254}
          />
        </label>
        <label>
          Password
          <input
            required
            name="password"
            type="password"
            autoComplete={signup ? 'new-password' : 'current-password'}
            minLength={10}
            maxLength={128}
            placeholder={signup ? 'At least 10 characters' : ''}
          />
        </label>
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}
        <button disabled={pending} className="submit">
          {pending ? 'Sandali…' : signup ? 'Request approval' : 'Sign in'}
        </button>
      </form>
      <button
        className="switch"
        onClick={() => {
          register(!signup)
          fail('')
        }}
      >
        {signup ? 'Back to sign in' : 'Create account'}
      </button>
    </main>
  )
}
