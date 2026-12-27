# Verifying Sikad

[Docs](README.md) · [Requirements](prd.md) · [Phone checks](pilot-guide.md#test-on-actual-phones)

## What has been checked

On 24 December 2026, every check below passed on Windows with Node.js 22.22.1, pnpm 10.28.1, Next.js 16.5.3 and OpenNext 1.21.2. All runs used synthetic accounts.

The same day, this build ran beside `f303608`, the last version served as a static export, with identical data. In 44 screen states, screenshots at 320, 390 and 1280 CSS pixels matched, as did page markup apart from generated class names. API responses matched except for a longer `Cache-Control` value on unknown signed-in routes and a redirect on `/api` URLs with a trailing slash. The API routing change below removed that redirect.

API routing, driver heartbeats, alerts and sign-out changed later that day. TypeScript, ESLint, Vitest, the Worker build and the full [isolated simulation](#isolated-simulation) passed again afterwards, on the code in `ff88fc1`. The built Worker also rejected oversized requests with `413`. The screenshot comparison, `pnpm run dev` and the preview relay were not repeated.

| Check | Recorded result |
| --- | --- |
| TypeScript, ESLint and Vitest | Passed. Eight dispatch tests, 13 API request tests, one encrypted Web Push test and two request address tests. The push test uses a simulated delivery endpoint. |
| Application build | Passed with `pnpm run build:worker`. |
| Playwright with desktop Chrome | The ride flow passed. The [width checks](../tests/pilot.mjs) tested the homeowner, driver and administrator home screens and the driver offer for horizontal overflow at 320, 360, 390, 430, 768 and 1280 CSS pixels. |
| Account and ride exceptions | Covered registration, pending access, approval, suspension, restoration, custom destination, no available driver, walk-in, pass, timeout, reconnect and administrator cancellation. |
| Development and phone preview | The ride flow passed under `pnpm run dev`, apart from the [WebSocket notices](#browser-checks-against-the-running-demo), and through the preview relay on the same computer. An interface edit appeared without a reload. |
| Concurrent dispatch | Fifteen authenticated requests completed in three groups of five, in queue order. No duplicate driver assignments or stranded requests remained. |

The simulation starts with 15 homeowners, five drivers, one administrator and 14 days of generated history covering 126 completed and 14 cancelled rides. It registers another account during the browser flow. The concurrent requests use authenticated API sessions. These counts describe test fixtures and test traffic only.

## Local setup

Use Node.js 22.22 and pnpm 10.28.1, the pnpm version pinned in [package.json](../package.json). The pilot runs with local Cloudflare bindings and requires no Cloudflare account.

```sh
git clone https://github.com/lysanderuy/sikad.git
cd sikad
pnpm install --frozen-lockfile
pnpm run setup
pnpm run dev
```

Open [Sikad on localhost](http://127.0.0.1:8788). On Windows, use `pnpm.cmd` if PowerShell overrides `pnpm`.

Interface changes reload in the browser. The [development script](../scripts/dev.mjs) runs `next dev` on port 8788 and the API Worker on port 8789. To run the built app on port 8788 instead, stop it and use `pnpm run preview`.

The repository sets `node-linker=hoisted` in [.npmrc](../.npmrc). On Windows, pnpm’s default symlinks make OpenNext bundle an unpatched copy of Next.js, and every page then fails with `Dynamic require of "/.next/server/middleware-manifest.json"`.

**Save the password printed on the first setup.** The [key generator](../scripts/keys.mjs) creates `.dev.vars` with authentication and Web Push keys only if the file is missing. Setup then runs `pnpm run db:migrate` and `pnpm run db:seed` against local D1. The [seed script](../scripts/seed.mjs) prints a new password each time, valid only for accounts created in that run. Rerunning setup preserves existing passwords and ride history. Keep `.dev.vars`, local state in `.wrangler/` and generated SQL in `.local/` private.

| Role | Demo accounts |
| --- | --- |
| Homeowner | `ana@sikad.test`, `leo@sikad.test` |
| Driver | `jun@sikad.test`, `ben@sikad.test`, `mia@sikad.test` |
| Administrator | `admin@sikad.test` |

## Wi-Fi preview

Start the built app with `pnpm run preview`. The relay blocks the extra routes `next dev` needs. In a second terminal, start the Wi-Fi relay with your computer’s private IPv4 address. Replace the example address with your own.

```sh
pnpm run wifi 192.168.1.50
```

Open the printed URL on port 8787 from a phone on the same trusted Wi-Fi. The [relay](../scripts/wifi.mjs) forwards Sikad routes to the Worker on port 8788. Use synthetic data because the connection uses unencrypted HTTP. Keep the computer awake and stop the relay with Ctrl+C when finished.

## Temporary HTTPS preview

For [phone checks](pilot-guide.md#test-on-actual-phones) that require HTTPS, the optional [preview script](../scripts/preview.mjs) opens a public Cloudflare tunnel to the local demo. Use synthetic data only. With `cloudflared` on your PATH and `pnpm run preview` running, start the preview in a second terminal.

```sh
node scripts/preview.mjs
```

On the phone, open the printed `origin`, enter `pass` at the preview gate, then sign in with a demo account. Keep the URL and both passwords private. Stop the tunnel with Ctrl+C. A new run creates a new preview password and can change the origin. Recheck notification permission and **Alerts** on the new origin.

## Repeat the checks

Run these checks from the repository root after installing dependencies. They need no running Worker or browser.

```sh
pnpm run typecheck
pnpm run lint
pnpm run test
```

Both browser checks require installed Google Chrome and a current build from `pnpm run build:worker`. The simulation stops if the build is older than the source. Choose the isolated run to leave the usual demo data untouched.

### Isolated simulation

After local setup, build the Worker and run the simulation. It supplies its own test password and starts a separate Worker on a free port.

```sh
pnpm run build:worker
node --experimental-strip-types tests/simulation.mjs
```

The [simulation](../tests/simulation.mjs) runs the [browser scenarios](../tests/pilot.mjs), additional account and ride checks, then the concurrent requests. Look for `Simulation passed` and exit code 0. Each run leaves its own database, fixture SQL, Worker log and screenshots in the printed `.local/pilot-*` directory. The first set of browser screenshots is in a nested `.local/` folder inside that directory. Keep these files private.

### Browser checks against the running demo

Start the built app with `pnpm run preview`. Under `pnpm run dev` the last assertion fails on development-only WebSocket notices.

**This run changes demo data.** It saves Ana’s block as 12, changes queue state and adds one completed and two cancelled rides on success. Start with no active rides and all drivers offline. Ana, Jun, Ben and the administrator must be approved and share the original seed password.

Set `SIKAD_DEMO_PASSWORD` to that password in a separate test terminal and run `pnpm run test:e2e`. The default target is `http://127.0.0.1:8788`. To check the Wi-Fi relay, pass its origin without a trailing slash, for example `pnpm run test:e2e http://192.168.1.50:8787`. The suite cannot unlock the HTTPS preview gate.

Look for `pilot passed` and exit code 0. This run writes screenshots directly under the repository’s `.local/` folder. After an interrupted run, check for [stuck rides](pilot-guide.md#resolve-a-stuck-ride) before retrying.

## Upgrade Next.js

Each [OpenNext adapter](https://www.npmjs.com/package/@opennextjs/cloudflare) release supports specific Next.js versions. Upgrade `next`, `eslint-config-next` and `@opennextjs/cloudflare` together, and check that `pnpm install` reports no unmet peer dependency. A successful build does not prove the app starts, so run the [isolated simulation](#isolated-simulation) afterwards.

## Where to look if a check fails

| Symptom | First check |
| --- | --- |
| A second request or a late acceptance succeeds | Check the server timestamp, active assignment and command receipt. Reproduce in the [dispatch tests](../src/modules/dispatch/dispatch.rules.test.ts). |
| A driver stays busy or gets skipped | Check for an active ride, walk-in, recent check-in and a previous pass on this request. Compare the two role views. |
| A view stays stale | Compare the latest `/api/view` response with the screen, then inspect the WebSocket refresh and reconnect path. |
| A screenshot shows old copy or controls | Confirm the app was rebuilt and the test is pointing to the expected Worker. |
| Every page returns a server error after an install or upgrade | Confirm `.npmrc` still sets `node-linker=hoisted`, then check the [Next.js and OpenNext versions](#upgrade-nextjs). |
| A phone makes no sound or gets no notification | Check whether the driver received an assignment first. Follow the [phone checklist](pilot-guide.md#test-on-actual-phones). |

## Still unverified

The app has not run on Cloudflare’s network. No test covers a sign-out that fails partway or whether a phone alerts again when a new notification replaces an earlier one. Physical handset delivery, installation, screen locking, battery restrictions, real mobile network changes, address clarity and queue fairness need field checks. The local simulation cannot establish service capacity, pickup times or reliability for a live subdivision.
