# Sikad

Sikad is a mobile-first web app for booking trisikad rides in Philippine subdivisions. Homeowners tap **Pasundo** to request a pickup at their saved address. The next driver in the **Pila** gets the request, and the homeowner sees who’s coming and when they arrive.

| Request a pickup | Accept a ride | Meet the driver |
| --- | --- | --- |
| ![Homeowner choosing Main Gate with two drivers available](docs/screenshots/pickup.png) | ![Driver reviewing the pickup address and destination before accepting](docs/screenshots/offer.png) | ![Homeowner notified that Jun has arrived in trisikad 014](docs/screenshots/arrival.png) |

## Why Sikad?

In a large subdivision, the main gate can be a long walk from home. That’s often where you catch a jeepney, buy groceries, or get to the main road. Without a landline to call the guardhouse, you might end up waiting outside for a passing trisikad.

Sikad lets you call for a ride from home while keeping the drivers’ usual *pila*, or turn order.

## How a ride works

1. **The driver joins the queue.** Tap **Sumali sa pila** to go online. Mark a walk-in passenger to pause new offers during a street pickup.
2. **The homeowner requests a ride.** Check **Sakayan** for the saved block, lot, phase and landmark. **Babaan** defaults to Main Gate. Tap **Pasundo** or choose **Iba pa** for another destination.
3. **The next driver gets 30 seconds.** Tap **Tanggapin** to accept or **Pass muna** to pass. If the offer expires, Sikad takes the driver offline and tries the next available driver. If everyone is busy, the homeowner sees their place in the waiting queue.
4. **Both sides follow the pickup.** The homeowner sees the driver’s name and vehicle number. The driver marks arrival, starts the trip and completes it. Both can find it under **Mga biyahe**.
5. **The driver returns to the back of the queue.** A driver who missed an offer can rejoin when ready.

Administrators approve new accounts, suspend or restore access, and cancel stuck requests. The pilot serves one subdivision. Fares and payments stay between the passenger and driver. The pixel art reflects ride status without tracking the driver’s location.

## Run locally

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

### Try both sides of a ride

Open two separate browser profiles or use one regular window and one private window. Regular tabs share a login.

| Role | Demo accounts |
| --- | --- |
| Homeowner | `ana@sikad.test`, `leo@sikad.test` |
| Driver | `jun@sikad.test`, `ben@sikad.test`, `mia@sikad.test` |
| Administrator | `admin@sikad.test` |

Sign in as Jun and join the queue. In the other window, sign in as Ana and tap **Pasundo**. Accept as Jun, then tap **Nandito na ako**, **Simulan ang biyahe** and **Tapusin ang biyahe**. To test reassignment, have Ben join after Jun and let Jun’s next offer expire.

### Test on a phone

Keep the Worker running. In a second terminal, start the Wi-Fi relay with your computer’s private IPv4 address. Replace the example address with your own.

```sh
pnpm run wifi 192.168.1.50
```

Open the printed URL on a phone connected to the same trusted Wi-Fi. The relay exposes only Sikad’s routes. Keep the computer awake and use synthetic data because the Wi-Fi preview uses unencrypted HTTP.

Live updates and in-app alerts work over Wi-Fi. Keep the driver screen open and tap once to enable sound. On a phone, installation and background notifications require HTTPS and a compatible browser. Notifications also require permission. Physical-device delivery, lock-screen behavior and battery-saving modes still need field testing.

## Tech stack

| Layer | Tools |
| --- | --- |
| Interface | Next.js 16, React 19, TypeScript, Tailwind CSS, CSS Modules |
| Client data | TanStack Query, Hono client, WebSockets |
| API and validation | Cloudflare Workers, Hono, Zod |
| Accounts and storage | Better Auth, Drizzle ORM, Cloudflare D1 |
| Dispatch | Cloudflare Durable Objects and alarms |
| Notifications | Service worker, Web Push, VAPID |
| Testing | Vitest, Playwright, Chrome |

## How dispatch works

The [Worker](src/server/worker.ts) authenticates each request. One [Durable Object](src/server/terminal.ts) handles the subdivision’s dispatch decisions in sequence so simultaneous requests cannot claim the same driver. [Dispatch rules](src/dispatch.ts) determine who gets the next offer and which ride details each account can see.

Alarms expire unanswered offers even when all browser tabs are closed. Online drivers check in every 20 seconds and become unavailable after 90 seconds without contact. Accepted trips survive a disconnect. WebSockets tell connected clients when to fetch an updated view.

The pilot stores the village state in one D1 row. Before extended use, move completed trips into indexed history storage.

## Testing

```sh
pnpm run typecheck
pnpm run lint
pnpm run test
```

**Isolated pilot simulation.** With Chrome installed, local keys and a current build, run the [simulation](tests/simulation.mjs) against a fresh local database.

```sh
node --experimental-strip-types tests/simulation.mjs
```

The simulation seeds 14 days of ride history for 15 homeowners, five drivers and one administrator. It runs mobile browser checks, then sends 15 concurrent requests through authenticated sessions and checks queue order, assignment and completion. Screenshots and logs stay under `.local`. The simulation leaves the running demo’s database untouched.

**Running demo.** To exercise the current demo accounts, keep the Worker running, leave the accounts idle and set `SIKAD_DEMO_PASSWORD` in the test terminal. Run `pnpm run test:e2e` against localhost or pass the Wi-Fi relay URL as an argument. This test writes demo ride history and includes a 30-second timeout check.
