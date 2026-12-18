# Verifying Sikad

[Docs](README.md) · [Requirements](prd.md) · [Phone checks](pilot-guide.md#test-on-actual-phones)

## What has been checked

The application baseline is `4a66160`. The following results describe local checks with synthetic accounts. The browser results come from the original MVP run. The documentation update reran type checking, lint and unit tests.

| Check | Recorded result |
| --- | --- |
| TypeScript, ESLint and Vitest | Passed. Seven dispatch tests and one encrypted Web Push test. The push test uses a simulated delivery endpoint. |
| Application build | Passed in the MVP run. |
| Playwright with desktop Chrome | The ride flow passed. The overflow checks covered 320, 360, 390, 430, 768 and 1280 CSS pixels. |
| Account and ride exceptions | Covered registration, pending access, approval, suspension, restoration, custom destination, no available driver, walk-in, pass, timeout, reconnect and administrator cancellation. |
| Concurrent dispatch | Fifteen authenticated requests completed in three groups of five, in queue order. No duplicate driver assignments or stranded requests remained. |

The simulation starts with 15 homeowners, five drivers, one administrator and 14 days of generated history covering 126 completed and 14 cancelled rides. It registers another account during the browser flow. The concurrent requests use authenticated API sessions. These counts describe test fixtures and test traffic only.

## Local setup

Use Node.js 22.22 and pnpm 10. The pilot runs with local Cloudflare bindings and requires no Cloudflare account.

```sh
git clone https://github.com/lysanderuy/sikad.git
cd sikad
pnpm install --frozen-lockfile
pnpm run setup
pnpm run build
pnpm run dev
```

Open [Sikad on localhost](http://127.0.0.1:8788). On Windows, use `pnpm.cmd` if PowerShell overrides `pnpm`.

Setup generates local signing keys, applies D1 migrations and creates six demo accounts. **Save the password printed on the first run.** Running setup again preserves existing passwords. Wrangler keeps local data under `.wrangler`. Rebuild and restart the Worker after changing the UI.

| Role | Demo accounts |
| --- | --- |
| Homeowner | `ana@sikad.test`, `leo@sikad.test` |
| Driver | `jun@sikad.test`, `ben@sikad.test`, `mia@sikad.test` |
| Administrator | `admin@sikad.test` |

## Wi-Fi preview

Keep the Worker running. In a second terminal, start the Wi-Fi relay with your computer’s private IPv4 address. Replace the example address with your own.

```sh
pnpm run wifi 192.168.1.50
```

Open the printed URL on a phone connected to the same trusted Wi-Fi. The relay exposes only Sikad’s routes. Keep the computer awake and use synthetic data because the Wi-Fi preview uses unencrypted HTTP.

## Repeat the checks

Run these commands from the repository root.

```sh
pnpm run typecheck
pnpm run lint
pnpm run test
```

For an isolated end-to-end run, use a current UI build and installed Chrome.

```sh
node --experimental-strip-types tests/simulation.mjs
```

The [simulation](../tests/simulation.mjs) starts its own local Worker with separate storage. It runs the [browser scenarios](../tests/pilot.mjs), additional account and ride checks, then the concurrent requests. Check the exit status and console assertions. Inspect logs and captures under `.local` when diagnosing a failure. Keep those files private.

For an existing local Worker, the browser suite uses the six demo accounts. Leave the accounts idle, set `SIKAD_DEMO_PASSWORD` only in the test terminal and run `pnpm run test:e2e`. The default target is localhost. The Wi-Fi relay URL can be passed as an argument. This suite changes queue state and writes ride history.

## Where to look if a check fails

| Symptom | First check |
| --- | --- |
| A second request or a late acceptance succeeds | Check the server timestamp, active assignment and command receipt. Reproduce in the [dispatch tests](../tests/dispatch.test.ts). |
| A driver stays busy or gets skipped | Check for an active ride, walk-in, recent check-in and a previous pass on this request. Compare the two role views. |
| A view stays stale | Compare the latest `/api/view` response with the screen, then inspect the WebSocket refresh and reconnect path. |
| A screenshot shows old copy or controls | Confirm the exported UI was rebuilt and the test is pointing to the expected Worker. |
| A phone makes no sound or gets no notification | Check whether the driver received an assignment first. Follow the [phone checklist](pilot-guide.md#test-on-actual-phones). |

## Still unverified

Physical handset delivery, installation, screen locking, battery restrictions, real mobile network changes, address clarity and queue fairness need field checks. The local simulation cannot establish service capacity, pickup times or reliability for a live subdivision.
