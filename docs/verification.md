# Verifying Sikad

[Docs](README.md) · [Requirements](prd.md) · [Phone checks](pilot-guide.md#test-on-actual-phones)

## What has been checked

On 19 December 2026, type checking, lint and unit tests passed on Windows with Node.js 22.22.1 and pnpm 10.28.1 at `ae1746b`. The application and test sources were unchanged from `4a66160`. The build, browser and concurrent dispatch results below come from the original local MVP run with synthetic accounts.

| Check | Recorded result |
| --- | --- |
| TypeScript, ESLint and Vitest | Passed. Seven dispatch tests and one encrypted Web Push test. The push test uses a simulated delivery endpoint. |
| Application build | Passed in the MVP run. |
| Playwright with desktop Chrome | The ride flow passed. The [width checks](../tests/pilot.mjs) tested the homeowner, driver and administrator home screens and the driver offer for horizontal overflow at 320, 360, 390, 430, 768 and 1280 CSS pixels. |
| Account and ride exceptions | Covered registration, pending access, approval, suspension, restoration, custom destination, no available driver, walk-in, pass, timeout, reconnect and administrator cancellation. |
| Concurrent dispatch | Fifteen authenticated requests completed in three groups of five, in queue order. No duplicate driver assignments or stranded requests remained. |

The simulation starts with 15 homeowners, five drivers, one administrator and 14 days of generated history covering 126 completed and 14 cancelled rides. It registers another account during the browser flow. The concurrent requests use authenticated API sessions. These counts describe test fixtures and test traffic only.

## Local setup

Use Node.js 22.22 and pnpm 10.28.1, the pnpm version pinned in [package.json](../package.json). The pilot runs with local Cloudflare bindings and requires no Cloudflare account.

```sh
git clone https://github.com/lysanderuy/sikad.git
cd sikad
pnpm install --frozen-lockfile
pnpm run setup
pnpm run build
pnpm run dev
```

Open [Sikad on localhost](http://127.0.0.1:8788). On Windows, use `pnpm.cmd` if PowerShell overrides `pnpm`.

Wrangler serves the exported UI from `out/`. After changing the UI, stop the Worker, run `pnpm run build` again and restart `pnpm run dev`.

**Save the password printed on the first setup.** The [key generator](../scripts/keys.mjs) creates `.dev.vars` with authentication and Web Push keys only if the file is missing. Setup then runs `pnpm run db:migrate` and `pnpm run db:seed` against local D1. The [seed script](../scripts/seed.mjs) prints a new password each time, valid only for accounts created in that run. Rerunning setup preserves existing passwords and ride history. Keep `.dev.vars`, local state in `.wrangler/` and generated SQL in `.local/` private.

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

Open the printed URL on port 8787 from a phone on the same trusted Wi-Fi. The [relay](../scripts/wifi.mjs) forwards Sikad routes to the Worker on port 8788. Use synthetic data because the connection uses unencrypted HTTP. Keep the computer awake and stop the relay with Ctrl+C when finished.

## Temporary HTTPS preview

For [phone checks](pilot-guide.md#test-on-actual-phones) that require HTTPS, the optional [preview script](../scripts/preview.mjs) opens a public Cloudflare tunnel to the local demo. Use synthetic data only. With `cloudflared` on your PATH and the Worker running, start the preview in a second terminal.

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

Both browser checks require a current UI build and installed Google Chrome. Choose the isolated run to leave the usual demo data untouched.

### Isolated simulation

After local setup and build, run the simulation directly. It supplies its own test password and starts a separate Worker on a free port.

```sh
node --experimental-strip-types tests/simulation.mjs
```

The [simulation](../tests/simulation.mjs) runs the [browser scenarios](../tests/pilot.mjs), additional account and ride checks, then the concurrent requests. Look for `Simulation passed` and exit code 0. Each run leaves its own database, fixture SQL, Worker log and screenshots in the printed `.local/pilot-*` directory. The first set of browser screenshots is in a nested `.local/` folder inside that directory. Keep these files private.

### Browser checks against the running demo

**This run changes demo data.** It saves Ana’s block as 12, changes queue state and adds one completed and two cancelled rides on success. Start with no active rides and all drivers offline. Ana, Jun, Ben and the administrator must be approved and share the original seed password.

Set `SIKAD_DEMO_PASSWORD` to that password in a separate test terminal and run `pnpm run test:e2e`. The default target is `http://127.0.0.1:8788`. To check the Wi-Fi relay, pass its origin without a trailing slash, for example `pnpm run test:e2e http://192.168.1.50:8787`. The suite cannot unlock the HTTPS preview gate.

Look for `pilot passed` and exit code 0. This run writes screenshots directly under the repository’s `.local/` folder. After an interrupted run, check for [stuck rides](pilot-guide.md#resolve-a-stuck-ride) before retrying.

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
