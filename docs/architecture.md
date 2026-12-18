# How Sikad dispatches a ride

[Docs](README.md) · [Product requirements](prd.md) · [Verification](verification.md)

Sikad serves one subdivision. A Cloudflare Worker serves the exported Next.js app and routes `/api/*` to Hono. A single Durable Object named `village` coordinates every ride. The local pilot runs these components through Wrangler and uses local D1 storage. The [Worker configuration](../wrangler.jsonc) and [Next.js configuration](../next.config.mjs) define this setup.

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

The [client](../src/app/page.tsx) fetches a fresh view after a change. Sockets carry a `refresh` signal. The [server](../src/dispatch.ts) selects which profile, addresses, active rides and history each account may receive. A driver sees the pickup while deciding whether to accept. History responses omit addresses, but the stored ride still contains its original pickup.

## Where changes belong

| Concern | Source |
| --- | --- |
| Sign-in, registration and navigation | [Login](../src/login.tsx), [screens](../src/screens.tsx) |
| Typed views, action payloads and validation | [Contract](../src/contract.ts), [network client](../src/network.ts) |
| Origin checks, sessions and routes | [Worker](../src/server/worker.ts), [Better Auth](../src/server/auth.ts) |
| Queue order, transitions, visibility and notification events | [Dispatch](../src/dispatch.ts) |
| Serialized updates, alarm scheduling and socket fan-out | [Terminal](../src/server/terminal.ts) |
| Enrollment and device subscriptions | [Accounts](../src/server/accounts.ts), [schema](../src/server/schema.ts) |
| Foreground sound and background alerts | [Alerts](../src/alerts.ts), [push sender](../src/server/push.ts), [service worker](../public/sw.js) |

## API contract

All routes below use the `/api` prefix. The Worker checks the request origin and expects JSON on POST. It derives the actor from the session cookie. The client cannot choose which user performs an action.

| Method and path | Behavior |
| --- | --- |
| `POST /register` | Create a pending homeowner or driver and sign them in. The local seed creates the admin. |
| `POST /login` | Verify email and password, then issue a session cookie. |
| `POST /logout` | Release driver availability and any unanswered offer, then end the session. |
| `GET /view` | Return the current role-specific view with server time. |
| `POST /act` | Apply one validated action and return the caller’s updated view. |
| `GET /live` | Upgrade an authenticated same-origin request to a WebSocket. |
| `GET /push` | Return the public application server key for browser push subscriptions. |
| `POST /push` | Save or remove a browser subscription for the signed-in user. |

A pickup request looks like this. Generate a new 32-character lowercase hexadecimal key for each distinct action.

```json
{
  "key": "71a2b1f96a5e44208bcd593a23d49472",
  "action": { "type": "request", "destination": "Main Gate" }
}
```

The same envelope supports `address`, `online`, `walkIn`, `ride`, `approve` and `heartbeat`. See [actionSchema](../src/contract.ts) for fields and valid ride steps. Invalid input returns `400`. An absent session on a protected route returns `401`. A rejected dispatch action returns `409`. Refresh the view before acting on a stale offer.

## Concurrency and recovery

The terminal serializes updates with `blockConcurrencyWhile`. It advances expired offers and presence before applying a command, schedules the next alarm and persists changed state. A read can therefore advance the queue. The [dispatch tests](../tests/dispatch.test.ts) exercise these rules without a browser.

The snapshot keeps the most recent 256 successful non-heartbeat command receipts across the village. Each receipt combines user ID and key. Replaying a retained key returns the current view without applying the action again. A new key represents a new command. Server checks still enforce one active ride per passenger and one assignment per driver.

| Signal | Current behavior |
| --- | --- |
| Offer deadline | 30 seconds. The server can reassign without an open browser. |
| Driver heartbeat | Every 20 seconds while online. After 90 seconds without contact, the driver becomes unavailable for new work. |
| WebSocket | Reconnect after 3 seconds and send a ping every 25 seconds. A ping does not renew driver availability. |
| View refresh | Re-fetch on socket open, refresh signal and page return, with a 15-second signed-in polling interval. |
| Web Push | Opt-in delivery through the browser’s push service. Messages expire after 30 seconds. Delivery is independent of dispatch. |

The [notification events](../src/dispatch.ts) target the driver on a new offer and the homeowner on acceptance, arrival, trip start and completion. Cancellation can notify both participants if they still have access. The messages omit the pickup address. A push subscription does not keep a driver online. If a phone stops sending heartbeats while locked, the driver can leave the queue before there is an offer to announce.

## Storage and deployment limits

[Initial migration](../migrations/0001_local.sql) creates the authentication tables, `roster` and `terminal`. Registration batches user, credential and enrollment writes. The terminal imports new roster entries into its snapshot. Later approvals, address changes, presence, ride state, history and receipts live in `terminal.data`. Editing the original roster will not update a profile already imported.

The [push migration](../migrations/0002_push.sql) stores device endpoints and subscription keys separately. The terminal uses its own SQLite storage for login and registration attempt counters. Sessions last seven days without automatic refresh.

The current Worker accepts local hosts. The [Wi-Fi relay](../scripts/wifi.mjs) and [optional temporary HTTPS preview](../scripts/preview.mjs) route selected requests to loopback. A production deployment needs its own origin policy, bindings, secrets and operational plan. Before sustained use, separate history from the single state row, define address retention and test backup and recovery. The client’s service worker handles notifications only. Ride actions require a connection.
