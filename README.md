# Sikad

A phone-first pilot for trisikad pickups in one Philippine subdivision. The Next.js static export and the Hono API share one local origin. Better Auth uses Drizzle and local D1. A single Durable Object serializes village dispatch, schedules offer and presence deadlines, and sends WebSocket refresh signals. Each client fetches only the data its account can see.

## First run

Use Node 22 and pnpm 10. On Windows, use pnpm.cmd if a PowerShell wrapper overrides pnpm.

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd setup
pnpm.cmd build
pnpm.cmd dev
```

Keep the password printed by the first seed. Repeating the seed preserves existing accounts and passwords. Local signing keys are generated once. Wrangler persists data under `.wrangler`. Use synthetic data and keep the development server on loopback.

Open [the computer preview](http://127.0.0.1:8788). To test on a phone, keep that process running. In a second terminal, pass the computer's private Wi-Fi IPv4 address to the relay. For example, run `pnpm.cmd wifi 192.168.1.50`. Open the printed HTTP URL on the same trusted Wi-Fi. The relay restricts routes to Sikad and leaves the development tools on loopback. The computer must remain awake. If the router changes the address, restart the relay with the new one.

This Wi-Fi preview uses unencrypted HTTP. Use only the pilot credentials and synthetic addresses. A firewall or Wi-Fi client isolation may prevent another device from reaching the computer. The local pilot needs no Cloudflare account or remote bindings. Rebuild and restart the Worker after UI changes.

## Try a ride

Use separate devices, browser profiles or a private window for independent sessions. Two standard tabs share a login.

| Account | Role |
| --- | --- |
| ana@sikad.test, leo@sikad.test | Homeowners |
| jun@sikad.test, ben@sikad.test, mia@sikad.test | Drivers |
| admin@sikad.test | Administrator |

1. Sign in as Jun and tap **Sumali sa pila**. Join as Ben too to try reassignment.
2. Sign in as Ana. Check **Sakayan** for the pickup address. **Babaan** defaults to Main Gate. Use **Iba pa** for another destination, or tap **Pasundo** immediately.
3. Jun can accept with **Tanggapin**, pass with **Pass muna**, or let 30 seconds expire. A missed offer takes the driver offline. Rejoin to receive requests again. A deliberate pass skips that request for the current shift.
4. Tap **Nandito na ako**, **Simulan ang biyahe**, then **Tapusin ang biyahe**. Check **Mga biyahe** for history. Drivers return to the back of the **Pila** after completion.
5. The avatar opens the account menu. New accounts require administrator approval. Admins can cancel stuck requests and suspend accounts. Finish or recover an in-progress trip before suspension.

Keep the driver screen open during LAN tests. Foreground sound requires a tap or keypress. Online drivers send a heartbeat every 20 seconds and become unavailable after 90 seconds without contact. Accepted rides survive disconnects. Reopen the app to resume. Without any available drivers, the homeowner can wait in the queue or cancel.

## Notifications and device checks

The local HTTP phone preview uses live updates and in-app alerts. Service workers, installation and push require a secure context on the phone. The loopback preview can register a service worker in supported browsers. Web Push requires opt-in and the browser's push service. The automated test checks encrypted payload creation with a simulated endpoint. Delivery to a physical handset, lock-screen behavior and battery-saving modes still need testing on a trusted HTTPS origin before field use.

## Verification

```powershell
pnpm.cmd typecheck
pnpm.cmd lint
pnpm.cmd test
pnpm.cmd build
```

With both servers running, Chrome installed, and demo accounts idle, supply the seed password in the current terminal as `SIKAD_DEMO_PASSWORD`. Run `pnpm.cmd test:e2e http://192.168.1.50:8787` using your relay address. This exercises multiple sessions, writes demo ride history and captures screenshots in `.local`. The timeout check takes at least 30 seconds.

For a repeatable pilot simulation, run `node --experimental-strip-types tests/simulation.mjs` with Node 22.22 or later, Chrome, local keys and a current build. It creates a separate local D1 database and Worker on a temporary loopback port. Each run seeds 14 days of synthetic data for 15 homeowners, five drivers and one administrator, runs the browser checks and exercises concurrent requests through authenticated API sessions. Screenshots and logs stay in the run directory under `.local`. The live preview and its database are independent.

This pilot stores a bounded recent command receipt list and the village state in one D1 row. Move completed trips to indexed history storage before extended production use. Payments, GPS tracking, and public deployment are outside this pilot.
