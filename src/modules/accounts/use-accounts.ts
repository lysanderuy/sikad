import { readJson } from '@/lib/hono/client'
import { accountsClient } from './accounts.rpc-client'
import type { LoginInput, RegistrationInput } from './accounts.validator'

const actions = {
  login: async (json: LoginInput) => readJson(await accountsClient.login.$post({ json })),
  register: async (json: RegistrationInput) => readJson(await accountsClient.register.$post({ json })),
  logout: async () =>
    readJson(
      await accountsClient.logout.$post(
        {},
        { headers: { 'Content-Type': 'application/json' }, init: { body: '{}' } },
      ),
    ),
}
export const useAccounts = () => actions
