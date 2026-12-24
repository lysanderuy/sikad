import { defineConfig, globalIgnores } from 'eslint/config'
import { readdirSync } from 'node:fs'
import next from 'eslint-config-next/core-web-vitals'
import ts from 'eslint-config-next/typescript'

const restrict = (files, patterns, ignores = []) => ({
  files,
  ignores,
  rules: { 'no-restricted-imports': ['error', { patterns }] },
})
const noServerCode = {
  regex: '\\.(service|handler|route|terminal|push)$|^@/(db|api|lib/auth)(/|$)',
  message: 'Client files must not import server code.',
}
const noRelativeEscape = {
  regex: '^(\\.\\./)+(modules|db|api|lib/auth)(/|$)',
  message: 'Use the @/ path so the import rules apply.',
}
const modules = readdirSync(new URL('./src/modules', import.meta.url))
const boundaries = modules.flatMap((name) => {
  const base = `src/modules/${name}`
  const shared = modules
    .filter((other) => other !== name)
    .map((other) => ({
      regex: `^@/modules/${other}/(?!${other}\\.(service|contract)$|use-[^/]+$)`,
      message: 'Reach other modules through their service, contract or use-* hooks.',
    }))
  const relative = (group) => ({ group: [group], message: 'Relative imports must stay in the module.' })
  const root = [...shared, relative('../**')]
  return [
    restrict([`${base}/*.{ts,tsx}`], root),
    restrict([`${base}/{use-*,*.browser,*.chime}.ts`], [...root, noServerCode]),
    restrict([`${base}/components/*.tsx`], [...shared, relative('../../**'), noServerCode]),
    restrict(
      [`${base}/*.{route,handler,service,terminal,push}.ts`],
      [
        ...root,
        { regex: '(^|/)(use-[^/]+$|components/)', message: 'Server files must not import client code.' },
      ],
    ),
  ]
})
export default defineConfig([
  ...next,
  ...ts,
  globalIgnores([
    '.next/**',
    '.open-next/**',
    '.wrangler/**',
    '.local/**',
    'out/**',
    'cloudflare-env.d.ts',
  ]),
  ...boundaries,
  restrict(
    ['src/{app,components,providers}/**/*.{ts,tsx}'],
    [
      {
        regex: '^@/modules/[^/]+/(?!components/|use-[^/]+$)',
        message: 'Pages and shared components may use only module components and use-* hooks.',
      },
      noServerCode,
      noRelativeEscape,
    ],
  ),
  restrict(
    ['src/lib/**/*.ts'],
    [{ regex: '^(@|(\\.\\./)*\\.\\.)/modules/', message: 'src/lib must not depend on modules.' }],
  ),
])
