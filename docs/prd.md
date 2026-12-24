# Sikad product requirements

Sikad coordinates trisikad pickups within one subdivision. Homeowners request a pickup, available drivers receive offers in queue order, and an administrator handles account access and stuck rides. Fares and payment remain between passenger and driver. The requirements below describe the local MVP.

[Docs](README.md) · [Product brief](product-brief.md) · [Architecture](architecture.md) · [Brand guidelines](brand-guidelines.md) · [Pilot guide](pilot-guide.md)

## Users and access

| Role | Pilot responsibilities |
| --- | --- |
| Homeowner | Register, maintain pickup address, request and cancel eligible rides, and see their own ride and history. |
| Driver | Register with a trisikad number, join or leave the queue, pause for a walk-in, respond to assigned offers, and advance assigned rides. |
| Administrator | Approve, suspend or restore non-admin accounts and recover active rides. Administrators see accounts and active rides across the pilot. |

### PR-01 Account access

Registration offers homeowner and driver roles. A homeowner supplies name, email, password, block and lot, with optional phase. A driver supplies name, email, password and trisikad number. Passwords must contain 10–128 characters. New accounts await approval. Pending and suspended accounts cannot perform dispatch actions or see operational data. Administrators cannot change their own or another administrator's approval. Approval of a driver fails if an approved driver already has the same vehicle number, ignoring case.

Check that a new user can sign in and see **Pending** under **Account** while the administrator sees them under **For approval**. After approval, the role’s home screen becomes available. Suspension keeps the account visible to its owner as **Suspended**. The [simulation](../tests/simulation.mjs) exercises registration, approval, suspension and restoration.

## Pickup and dispatch

### PR-02 Request

An approved homeowner can edit **Sakayan** from home or **Account** while they have no active request. Block and lot are required. Phase and landmark are optional. The homeowner can add a landmark after registration.

**Babaan** starts at **Main Gate**. **Iba pa** accepts a destination of 1–64 characters after trimming spaces. The selection can carry over to the next ride while the screen stays open. **Pasundo** saves a copy of the pickup and destination. To correct either before boarding, cancel the request and submit a new one.

Check that a second active request and an address change during a ride are rejected. If nobody qualifies, the ride stays in `waiting`. Its position counts only requests still in that stage, starting at 1. An offered ride leaves the waiting list. If released, it returns in order of its original request time. See the [dispatch tests](../src/modules/dispatch/dispatch.rules.test.ts).

### PR-03 Driver queue

An approved driver joins the back of **Pila** with **Sumali sa pila**. Only online drivers with a current check-in, no walk-in and no active assignment have a numbered place. Sikad considers waiting requests oldest first. Each goes to the first available driver who has not already passed on that request this shift.

A driver can be available for one homeowner and ineligible for another. If Jun is the only driver and passes on Ana’s request, Ana sees **Wala pang tumanggap**. Jun can take Leo’s later request while Ana keeps her original place.

An available driver can tap **May walk-in na pasahero** to pause offers. A walk-in changes availability without creating a ride or history entry. **Tapusin ang walk-in** returns the driver to the back. Completion or cancellation of an assigned pickup also sends an online driver to the back. A waiting request can reach them immediately.

Check that a driver never has two active assignments and receives no offers during a walk-in. With two waiting homeowners and a driver eligible for both, the earlier request gets the offer. See the [dispatch tests](../src/modules/dispatch/dispatch.rules.test.ts) and [concurrent simulation](../tests/simulation.mjs).

### PR-04 Offer response

An offer lasts 30 seconds. The assigned driver can accept before expiry or decline. Declining releases the request, moves that driver to the back, and skips them for that request until a fresh online shift. A timeout also releases the request and takes the driver offline. The next eligible driver is offered the ride, or it remains waiting if none qualifies.

The offer takes over the driver’s screen. **Tanggapin** and **Pass muna** are the two responses. Signing out or going offline from another session releases the offer. A driver must go offline and rejoin before they can receive a request they passed on.

Check that an acceptance at or after expiry fails and that a returning driver can receive a previously missed offer. See the [dispatch tests](../src/modules/dispatch/dispatch.rules.test.ts) and [pilot test](../tests/pilot.mjs).

### PR-05 Presence and reconnect

Online drivers send a check-in every 20 seconds. After 90 seconds without a check-in, Sikad takes the driver offline, clears any walk-in and releases any unanswered offer. Reading the queue does not renew availability. Server alarms handle deadlines even when tabs are closed. The app disables offer controls when it detects a connection problem or the countdown expires.

From acceptance through the trip, the driver cannot use **Mag-offline**. Signing out or losing presence takes them offline but preserves the assignment. On return they can continue the ride. After finishing, an offline driver must rejoin **Pila** to receive new offers.

Check the driver’s queue status and the active ride separately after reconnecting. The [dispatch tests](../src/modules/dispatch/dispatch.rules.test.ts) cover stale presence. The [simulation](../tests/simulation.mjs) checks the homeowner’s view after reconnecting.

### PR-06 Ride progress

Only the assigned driver can advance an offered ride. The homeowner sees the driver’s name and vehicle number as soon as the offer goes out. **Paparating na** confirms acceptance. **Cancel pasundo** is available through arrival.

| Stage | Homeowner sees | Driver’s next action |
| --- | --- | --- |
| `waiting` | Naghihintay ng driver and waiting position | No driver assigned |
| `offered` | Tinatawag ang driver | **Tanggapin** or **Pass muna** |
| `accepted` | Paparating na si Jun | **Nandito na ako** at pickup |
| `arrived` | Nandito na si Jun | **Simulan ang biyahe** on boarding |
| `riding` | Nasa biyahe | **Tapusin ang biyahe** at drop-off |
| `completed` or `cancelled` | Tapos na or Kinansela in history | No further ride action |

Jun is the example driver. A pass or timeout releases the offer on the same request. The homeowner keeps the original request time.

Verify that only the assigned driver can advance a ride, and steps out of order are rejected. A homeowner cannot cancel another person's ride or cancel after the trip has started. Completed and cancelled rides appear in the relevant users' history. The [dispatch tests](../src/modules/dispatch/dispatch.rules.test.ts) and [pilot test](../tests/pilot.mjs) exercise ownership and progress.

## Administration and privacy

### PR-07 Recovery and suspension

An administrator can cancel any active ride to recover a stuck request. Suspending a homeowner cancels their active pre-trip request. Suspending a driver with an outstanding offer releases it for reassignment. Suspending a driver on an accepted or arrived ride cancels that ride. Suspension during a ride in progress is rejected until the ride is completed or recovered. Restoration returns account access, subject to vehicle-number uniqueness.

Verify that recovery is denied to non-admins and for completed or cancelled rides. A suspended driver is offline. A released offer can be reassigned, and cancelled rides no longer block participants. See [dispatch tests](../src/modules/dispatch/dispatch.rules.test.ts) and [pilot test](../tests/pilot.mjs).

### PR-08 Data visibility

All approved accounts can see approved drivers’ names, vehicle numbers, status and available queue positions. The [server view](../src/modules/dispatch/dispatch.rules.ts) limits other data by role.

| Account | Active data | History |
| --- | --- | --- |
| Homeowner | Own request, including pickup and current driver if assigned | Own completed and cancelled requests, including cancellations without a driver |
| Driver | Assigned pickup, homeowner and destination from the offer onward | Completed or cancelled rides where they remained assigned |
| Administrator | All profiles, including addresses, and all active rides | All completed and cancelled rides |
| Pending or suspended | Own profile and account status only | None |

A pass or timeout removes that pickup from the previous driver’s view. **Mga biyahe** lists the most recently requested rides first, using request time. History responses include the ride ID, outcome, request time, participant names and destination. The original pickup stays in storage but is omitted from history responses.

Verify that an unrelated user cannot retrieve another person's active pickup details or operate their ride. Pending and suspended users receive no operational lists. Location is not tracked. See [dispatch tests](../src/modules/dispatch/dispatch.rules.test.ts) and [pilot test](../tests/pilot.mjs).

## Mobile experience and pilot checks

### PR-09 Mobile use

The primary flow must fit a 320 px viewport without horizontal scrolling. Live updates bring an offer to the front of the driver’s screen. After a tap or keypress enables audio, the app can chime for a driver’s new offer or a homeowner’s acceptance and arrival updates.

**Account → Alerts** controls optional Web Push on that browser. Phone installation and background alerts need a compatible browser and trusted HTTPS. Push also needs permission. A subscription does not keep a driver in the queue. The HTTP Wi-Fi preview is for synthetic data on a trusted network.

Verify that the pilot flow can be exercised at phone widths, including request, offer, arrival and completion. The [pilot test](../tests/pilot.mjs) checks phone widths and the live flow. Actual notification delivery is not established by that test.

Use the [physical phone checklist](pilot-guide.md#test-on-actual-phones) for lock-screen behavior, reconnects, sound and battery-saving modes. Check the [verification record](verification.md) for what the automated runs covered.

## Outside this pilot

Sikad leaves fares and payments to participants. It does not track driver location, calculate an ETA or coordinate multiple subdivisions. Avoid promising an available driver, a specific pickup time or guaranteed notification delivery.
