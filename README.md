# Sikad

Sikad is a mobile-first web app for requesting trisikad rides in a Philippine subdivision. One tap on **Pasundo** requests a pickup at the homeowner’s saved block and lot. The offer goes to the next available driver in the *pila*, the local term for the queue.

<table>
  <tr>
    <td align="center" valign="top" width="33%">
      <img src="docs/screenshots/pickup.png" alt="Homeowner choosing Main Gate with two drivers available"><br>
      <em>Homeowner pickup</em>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="docs/screenshots/offer.png" alt="Driver reviewing the pickup address and destination before accepting"><br>
      <em>Driver offer</em>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="docs/screenshots/arrival.png" alt="Homeowner notified that Jun has arrived in trisikad 014"><br>
      <em>Driver arrival</em>
    </td>
  </tr>
</table>

## Product overview

In a large subdivision, reaching the main road to catch a jeepney or buy groceries can mean a long walk to the gate. Households without a landline to call the guardhouse often wait outside for a passing trisikad. With Sikad, residents can wait indoors and see who’s coming.

| Feature | How it works |
| --- | --- |
| **Pasundo** | The homeowner’s saved pickup includes a block and lot, with optional phase and landmark details. The destination defaults to Main Gate and can be changed for each ride. |
| **Pila** | Residents see driver status and turn order. If no driver is eligible for a pickup, the homeowner sees their place among waiting requests. |
| **Walk-ins** | Drivers can take a passenger at the terminal, pause incoming offers and return to the back of the line after the trip. |
| **Ride status** | The homeowner sees the driver’s name, trisikad number and arrival status. The pixel-art street scene changes as the ride progresses. |
| **Alerts** | The app can chime for new offers, acceptance and arrival. On supported devices, users can also opt in to Web Push. |
| **Ride history** | Homeowners and drivers can review their completed and cancelled trips under **Mga biyahe**. |
| **Administration** | Administrators approve accounts, suspend or restore access and resolve stuck rides. |

The repository is configured for a local pilot in one subdivision. Drivers mark their own arrival. The app does not track GPS location or calculate an ETA. Passengers and drivers agree on fares and handle payment directly.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS, CSS Modules |
| Hosting | Cloudflare Workers, OpenNext |
| Client data | TanStack Query, Hono client |
| API | Hono, Zod |
| Authentication | Better Auth |
| Storage | Cloudflare D1, Drizzle ORM |
| Dispatch | Cloudflare Durable Objects and alarms |
| Live updates and notifications | WebSockets, Web Push, VAPID, service worker |
| Testing | Vitest, Playwright |

## Project structure

```text
sikad/
├── src/
│   ├── app/              Next.js layout, page and global styles
│   ├── modules/
│   │   ├── accounts/     Sign-in, registration and sign-out
│   │   ├── alerts/       Web Push, browser notifications and sound
│   │   └── dispatch/     Queue rules, Durable Object, live updates and ride screens
│   ├── components/       App shell, pixel-art scenes and sprites
│   ├── providers/        App-wide React providers
│   ├── lib/              Authentication, API middleware and errors
│   ├── db/               Authentication tables and D1 migrations
│   ├── api.ts            Hono app that mounts the module routes
│   ├── worker.ts         Worker entry point for the API and OpenNext
│   └── worker.dev.ts     API Worker for local development
├── public/               App icons, manifest and service worker
├── scripts/              Local setup, seed data and preview tools
├── tests/                Browser checks
├── docs/                 Product, design and technical documentation
└── wrangler.jsonc        Worker configuration and Cloudflare bindings
```

## Dispatch architecture

The [Worker](src/worker.ts) runs Next.js through OpenNext, with a Hono API that authenticates each request. One [Durable Object](src/modules/dispatch/dispatch.terminal.ts) processes dispatch actions in sequence for the subdivision and saves the resulting state in D1. This prevents simultaneous requests from claiming the same driver.

The [dispatch rules](src/modules/dispatch/dispatch.rules.ts) consider waiting requests in creation order. Each goes to the first eligible driver in the *pila*. A driver has 30 seconds to accept. Passing moves the driver to the back of the line and skips them for that pickup until they go offline and rejoin. A timeout takes the driver offline. In either case, the request keeps its original place when Sikad looks for another driver.

Durable Object alarms handle deadlines even when browser tabs are closed. Online drivers check in every 20 seconds and become unavailable after 90 seconds without contact. An accepted ride stays assigned through a disconnect.

WebSockets signal connected clients to fetch their latest view. Subscribed devices can receive alerts through Web Push. Each account receives only the ride details available to its role.

## Documentation

Start with the [documentation index](docs/README.md) for the product brief, requirements and brand guide. The [architecture and API](docs/architecture.md) explain how dispatch works. For hands-on use, see [local setup and verification](docs/verification.md#local-setup) and the [pilot guide](docs/pilot-guide.md).
