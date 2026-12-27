# How Sikad dispatches a ride

[Docs](README.md) · [Product requirements](prd.md) · [Verification](verification.md)

Sikad serves one subdivision. Next.js runs on a Cloudflare Worker through [OpenNext](../open-next.config.ts), and the same Worker sends `/api/*` straight to Hono. A single Durable Object named `village` coordinates every ride. The local pilot runs these components through Wrangler and uses local D1 storage. The [Worker configuration](../wrangler.jsonc) and [Next.js configuration](../next.config.ts) define this setup.

## Request layers

```text
page or component
  → use-<name>.ts               hooks and TanStack Query
  → <module>.rpc-client.ts      typed Hono client
  → Worker → Hono API app       size limit and origin checks
  → <module>.route.ts           paths, sign-in check and validation
  → <module>.handler.ts         request in, response out
  → <module>.service.ts         accounts, push storage and calls to the terminal
  → Terminal and Cloudflare D1
```

Code lives in three modules under [src/modules](../src/modules/): `accounts`, `alerts` and `dispatch`. A module reaches another only through its `.service`, `.contract` or `use-*` files. Pages and shared components use only module components and hooks. Client files do not import server code. [ESLint](../eslint.config.mjs) enforces these rules.

Queue rules stay in one file, [dispatch.rules.ts](../src/modules/dispatch/dispatch.rules.ts), which has no framework or storage code. The Durable Object, the unit tests and the simulation all run it directly.

The [API app](../src/api.ts) mounts the module routes and takes its Cloudflare bindings as an argument, because two entry points run it.

| Entry point | Role |
| --- | --- |
| [Worker](../src/worker.ts) | Answers `/api/*`, passes other requests to OpenNext and exports the `Terminal` Durable Object. OpenNext loads a whole request body into memory, so Hono must see API requests first for its size limit to work. |
| [Development Worker](../src/worker.dev.ts) | Serves the whole API while `next dev` serves the interface. One process then owns the local database and the Durable Object. |

The development proxy changes the address a request appears to come from. [publicRequest](../src/lib/hono/public-request.ts) restores it before the origin checks run.

## One request, two screens

```mermaid
sequenceDiagram
    actor Ana as Homeowner
    participant API as Worker
    participant T as Village terminal
    participant DB as D1
    actor Jun as Driver
    Ana->>API: Pasundo
    API->>T: Authenticated user ID, action and request key
    T->>DB: Load saved state and roster
    T->>T: Match first eligible driver and schedule alarm
    T->>DB: Save offer and receipt
    T-->>Jun: WebSocket refresh
    T-->>API: Homeowner view
    API-->>Ana: Request offered
    Jun->>API: Fetch driver view
    API->>T: Read as Jun
    T-->>API: Offer, pickup and deadline
    API-->>Jun: Show Tanggapin and Pass muna
    Jun->>API: Accept offer
    API->>T: Validate assignment and deadline
    T->>DB: Save accepted ride
    T-->>Ana: WebSocket refresh
    Ana->>API: Fetch current ride
    API-->>Ana: Paparating na si Jun
```

The [client](../src/modules/dispatch/use-dispatch.ts) caches one view per signed-in session. A successful action returns the caller’s updated view. The client keeps a newer cached view if it has already arrived, then fetches again. WebSockets broadcast a `refresh` signal without ride data. The [server](../src/modules/dispatch/dispatch.rules.ts) filters each response by [role and assignment](prd.md#pr-08-data-visibility).

## Where changes belong

| Concern | Source |
| --- | --- |
| Sign-in, registration and navigation | [App shell](../src/components/shared/app-shell.tsx), [login](../src/modules/accounts/components/login.tsx), [screens](../src/modules/dispatch/components/dispatch-screens.tsx) |
| Typed views, action payloads and validation | [Contract](../src/modules/dispatch/dispatch.contract.ts), [client](../src/modules/dispatch/dispatch.rpc-client.ts), [hooks](../src/modules/dispatch/use-dispatch.ts) |
| Origin checks, sessions and routes | [API app](../src/api.ts), [middleware](../src/lib/hono/middleware/), [Better Auth](../src/lib/auth/auth.ts) |
| Queue order, transitions, visibility and notification events | [Dispatch rules](../src/modules/dispatch/dispatch.rules.ts) |
| Serialized updates, alarm scheduling and socket fan-out | [Terminal](../src/modules/dispatch/dispatch.terminal.ts) |
| Enrollment and device subscriptions | [Accounts](../src/modules/accounts/accounts.service.ts), [alerts](../src/modules/alerts/alerts.service.ts), [roster migration](../src/db/migrations/0001_local.sql), [push migration](../src/db/migrations/0002_push.sql) |
| Better Auth tables and Drizzle mappings | [Schema](../src/db/schema/auth.ts) |
| Foreground sound and background alerts | [Alert hooks](../src/modules/alerts/use-alerts.ts), [push sender](../src/modules/alerts/alerts.push.ts), [service worker](../public/sw.js) |

## API contract

All paths below use the `/api` prefix. The [origin check](../src/lib/hono/middleware/origin.middleware.ts) accepts `localhost`, `127.0.0.1` and private IPv4 hosts. Request bodies are limited to 16 KiB. Larger ones get `413`. POST requires a matching `Origin` and `Content-Type: application/json`. Ordinary GET requests may omit `Origin`. If present, it must match. The WebSocket upgrade always requires a matching origin.

Registration and login return a session cookie on success. Logout checks for an existing session before releasing a driver’s shift. The other routes require a session and derive the actor from it.

| Method and path | Behavior |
| --- | --- |
| `POST /register` | Create a pending homeowner or driver and sign them in. The local seed creates the admin. |
| `POST /login` | Verify email and password, then issue a session cookie. |
| `POST /logout` | Send `{}`. Release driver availability and any unanswered offer, then end the session. Accepted rides stay assigned. |
| `GET /view` | Return the current role-specific view with server time. |
| `POST /act` | Apply one validated action and return the caller’s updated view. |
| `GET /live` | Upgrade an authenticated same-origin request to a WebSocket. |
| `GET /push` | Return the public application server key as `{ "key": "…" }`. |
| `POST /push` | Save a subscription with `endpoint` and `keys` (`p256dh`, `auth`), or remove it with `{ "remove": "<endpoint>" }`. Success returns `{ "ok": true }`. |

### Accounts

Login takes `email` (up to 254 characters) and `password` (10–128 characters). Registration also requires `name`, `role`, `vehicle`, `block`, `lot` and `phase`. Send an empty string for unused fields, as the [registration form](../src/modules/accounts/components/login.tsx) does. A `homeowner` needs block and lot. A `driver` needs a vehicle number. Name, block, lot and phase allow up to 64 trimmed characters each, vehicle up to 12. Landmark starts empty.

The terminal counts validated attempts in fixed one-minute windows. Login allows 20 per lowercased email address. Registration allows 20 across the whole pilot. Sessions expire after seven days without automatic refresh.

### Dispatch actions

A pickup request looks like this. Generate a new 32-character lowercase hexadecimal key for each distinct action.

```json
{
  "key": "71a2b1f96a5e44208bcd593a23d49472",
  "action": { "type": "request", "destination": "Main Gate" }
}
```

The [shared contract](../src/modules/dispatch/dispatch.contract.ts) validates the envelope. [Dispatch](../src/modules/dispatch/dispatch.rules.ts) checks approval, ownership, current stage and deadlines. These are the fields inside `action` in addition to `type`.

| Type | Fields | Effect |
| --- | --- | --- |
| `address` | `address` with `block`, `lot`, `phase`, `landmark` | Homeowner updates the saved pickup between rides. Use empty strings for omitted phase or landmark. Landmark allows 140 characters. |
| `request` | `destination` | Homeowner requests a pickup. The destination must have 1–64 trimmed characters. |
| `online` | Boolean `value` | Driver joins or leaves the queue. |
| `walkIn` | Boolean `value` | Driver starts or ends a walk-in. |
| `heartbeat` | None | Renew presence for an online driver. No effect for other approved callers. |
| `ride` | Ride `id` and `step` | Assigned driver uses `accept`, `decline`, `arrive`, `start` or `complete`. The homeowner can `cancel` before boarding. An administrator can `recover` any active ride by cancelling it. |
| `approve` | Account `id` and Boolean `value` | Administrator approves or restores with `true`, suspends with `false`. |

### Responses and errors

Both `GET /view` and successful `POST /act` return a [View](../src/modules/dispatch/dispatch.contract.ts). It includes `me`, `online`, `walkIn`, `drivers`, `active`, `history`, `users`, `rides` and `serverTime`. Administrators receive active rides in `rides` and profiles in `users`. For other roles those arrays are empty and `active` holds their own current ride or `null`. Times are Unix milliseconds. Only an offer has an `expiresAt` deadline. Only a waiting ride has a numbered passenger position.

| Status | Meaning |
| --- | --- |
| `400` | Invalid payload, unsupported push endpoint or invalid WebSocket upgrade |
| `401` | Failed sign-in or missing session on a protected route |
| `403` | Disallowed host, origin or content type, or incomplete account enrollment |
| `404` | Unknown path under `/api` |
| `409` | Dispatch rejected the action, email already registered, or account created but automatic sign-in failed. Read the `error` message and refresh the view for stale assignments. |
| `413` | Request exceeds the body limit |
| `429` | Login or registration limit reached |
| `503` | Logout could not release the driver’s shift |

## Concurrency and recovery

The terminal serializes updates with `blockConcurrencyWhile`. It advances expired offers and presence before applying a command, schedules the next alarm and persists changed state. A read can therefore advance the queue. The [dispatch tests](../src/modules/dispatch/dispatch.rules.test.ts) exercise these rules without a browser.

The snapshot keeps the most recent 256 successful non-heartbeat command receipts across the village. Each receipt combines user ID and key. To retry an uncertain submission, resend the same envelope. Replaying a retained key returns the current view without applying the action again, even if the payload differs. The [browser client](../src/modules/dispatch/use-dispatch.ts) generates a fresh key for each call. Server checks still enforce one active ride per homeowner and one assignment per driver.

| Signal | Current behavior |
| --- | --- |
| Offer deadline | 30 seconds. The server can reassign without an open browser. |
| Driver heartbeat | On opening, on return to the app and every 20 seconds while online. After 90 seconds without contact, the driver becomes unavailable for new work. |
| WebSocket | Reconnect after 3 seconds and send a ping every 25 seconds. A ping does not renew driver availability. |
| View refresh | Re-fetch on socket open, refresh signal and page return, with a 15-second signed-in polling interval. |
| Web Push | Opt-in delivery through the browser’s push service. The sender sets a 30-second time to live. An already displayed notification can outlast an offer. |

## Notifications

The [in-app chime](../src/modules/alerts/alerts.chime.ts) uses browser audio after user interaction. It plays for a new driver offer and for acceptance and arrival on the homeowner’s screen. It works independently of the **Alerts** subscription.

The [notification events](../src/modules/dispatch/dispatch.rules.ts) target the driver on a new offer and the homeowner on acceptance, arrival, trip start and completion. Cancellation can notify both participants if they still have access. A new offer, acceptance, arrival and cancellation ask the browser to alert again when they replace an earlier notification. Trip start and completion replace it silently. The messages omit the pickup address. A push subscription does not keep a driver online. If a phone stops sending heartbeats while locked, the driver can leave the queue before there is an offer to announce.

When a browser signs in, [Alerts](../src/modules/alerts/alerts.browser.ts) registers any existing subscription to the current account. Each endpoint belongs to one account at a time. Sign-out unsubscribes that browser, then tries to remove its record from the server before ending the session. If the removal fails, the next `404` or `410` from the push service clears the record. Other devices have separate subscriptions.

The [push validator](../src/modules/alerts/alerts.validator.ts) accepts HTTPS endpoints on its allowlist for Google, Mozilla and Apple. After saving dispatch state, the terminal sends each alert in the background with a six-second request timeout. It removes subscriptions on `404` or `410` and logs other failures without the endpoint. The [service worker](../public/sw.js) uses one notification tag, `sikad-ride`. Tapping a notification focuses an existing window or opens the home page. Always use the current view to decide whether an offer is still open.

## Storage and deployment limits

[Initial migration](../src/db/migrations/0001_local.sql) creates the authentication tables, `roster` and `terminal`. Registration batches user, credential and enrollment writes. The terminal imports new roster entries into its snapshot. Later approvals, address changes, presence, ride state, history and receipts live in `terminal.data`. Editing the original roster will not update a profile already imported.

The [push migration](../src/db/migrations/0002_push.sql) stores each endpoint and its keys separately from the snapshot. The terminal uses its own SQLite storage for login and registration attempt counters.

[Wrangler](../wrangler.jsonc) serves static files from `.open-next/assets`, sends other requests to the Worker, binds `DB` to `sikad-db` and `TERMINAL` to the SQLite-backed `Terminal` class. [Local setup](verification.md#local-setup) creates `AUTH_SECRET`, `VAPID_PUBLIC` and `VAPID_PRIVATE`. The checked-in D1 ID is a placeholder. Both Workers.dev and preview URLs are disabled in this configuration.

The current Worker accepts local hosts. The [Wi-Fi relay](../scripts/wifi.mjs) and [optional temporary HTTPS preview](../scripts/preview.mjs) route selected requests to loopback. A production deployment needs its own origin policy, bindings, secrets and operational plan. Before sustained use, separate history from the single state row, define address retention and test backup and recovery. The client’s service worker handles notifications only. Ride actions require a connection.
