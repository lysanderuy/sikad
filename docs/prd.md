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

Verify that a pending user sees their own account state but no drivers, rides or history. An approved user can use the actions allowed for their role. A suspended user loses dispatch access. See [dispatch tests](../tests/dispatch.test.ts).

## Pickup and dispatch

### PR-02 Request

An approved homeowner taps **Pasundo** to request a ride from their saved pickup address. **Main Gate** is the default destination. **Iba pa** lets the homeowner enter another nonempty destination. Block and lot are required, while phase and landmark can be empty. The request captures the address at creation. The homeowner cannot change the address during an active ride.

Verify that a second active request and an address change during a ride are rejected. When no eligible driver is available, the ride remains waiting and its owner sees its place among waiting rides. Requests are considered in creation order. [Dispatch tests](../tests/dispatch.test.ts) cover these cases.

### PR-03 Driver queue

An approved driver explicitly goes online to enter the back of the queue. Eligible drivers are online, recently present, not handling a walk-in and without an active ride. For each waiting request in creation order, Sikad offers it to the eligible driver who has been in line longest. A driver who already passed on that request during this shift is skipped. A driver can mark a walk-in only while available and online. Ending the walk-in returns them to the back. Completing a ride also returns an online driver to the back.

Verify that a driver cannot receive simultaneous rides. A walk-in driver receives no offer until available again. With two waiting homeowners and a driver eligible for both, the earlier request gets the offer. See [dispatch tests](../tests/dispatch.test.ts) and the [pilot test](../tests/pilot.mjs).

### PR-04 Offer response

An offer lasts 30 seconds. The assigned driver can accept before expiry or decline. Declining releases the request, moves that driver to the back, and skips them for that request until a fresh online shift. A timeout also releases the request and takes the driver offline. The next eligible driver is offered the ride, or it remains waiting if none qualifies.

Verify that the server rejects an acceptance at or after expiry. A declined or timed-out request does not repeatedly cycle through the same driver. A driver who goes online again can be considered for active requests, including a previously missed one. Going offline or signing out during an offer releases it. Signing out after acceptance preserves the assignment. [Dispatch tests](../tests/dispatch.test.ts) cover expiry, rejoining and logout.

### PR-05 Presence and reconnect

Online drivers check in every 20 seconds. After 90 seconds without contact they become offline, and any outstanding offer is released. The server schedules expiry even when browser tabs are closed. An accepted ride remains active through disconnection. The offer controls are disabled while disconnected. On reconnect the server checks the deadline and assignment again.

Verify that a stale driver is unavailable, while an accepted ride is not cancelled merely by disconnecting. A returning driver can explicitly rejoin the queue. See [dispatch tests](../tests/dispatch.test.ts) and [pilot test](../tests/pilot.mjs).

### PR-06 Ride progress

Only the assigned driver advances an offered ride. The homeowner sees the driver’s name and vehicle number after assignment. **Cancel pasundo** is available through arrival.

| Stage | Homeowner sees | Driver’s next action |
| --- | --- | --- |
| `waiting` | Naghihintay ng driver and waiting position | No driver assigned |
| `offered` | Tinatawag ang driver | **Tanggapin** or **Pass muna** |
| `accepted` | Paparating na si Jun | **Nandito na ako** at pickup |
| `arrived` | Nandito na si Jun | **Simulan ang biyahe** on boarding |
| `riding` | Nasa biyahe | **Tapusin ang biyahe** at drop-off |
| `completed` or `cancelled` | Tapos na or Kinansela in history | No further ride action |

Jun is the example driver. A pass or timeout releases the offer on the same request. The homeowner keeps the original request time.

Verify that only the assigned driver can advance a ride, and steps out of order are rejected. A homeowner cannot cancel another person's ride or cancel after the trip has started. Completed and cancelled rides appear in the relevant users' history. The [dispatch tests](../tests/dispatch.test.ts) and [pilot test](../tests/pilot.mjs) exercise ownership and progress.

## Administration and privacy

### PR-07 Recovery and suspension

An administrator can cancel any active ride to recover a stuck request. Suspending a homeowner cancels their active pre-trip request. Suspending a driver with an outstanding offer releases it for reassignment. Suspending a driver on an accepted or arrived ride cancels that ride. Suspension during a ride in progress is rejected until the ride is completed or recovered. Restoration returns account access, subject to vehicle-number uniqueness.

Verify that recovery is denied to non-admins and for completed or cancelled rides. A suspended driver is offline. A released offer can be reassigned, and cancelled rides no longer block participants. See [dispatch tests](../tests/dispatch.test.ts) and [pilot test](../tests/pilot.mjs).

### PR-08 Data visibility

Approved users can see the approved driver list, including names, vehicle numbers, status and available queue position. The requesting homeowner and the currently assigned driver can see the pickup, including during the offer. After a pass or timeout, that driver loses access to the pickup in the current view. Administrators can see all user profiles, including addresses, active rides and history. History responses include the stage, request time, participant names and destination. The server retains the original pickup in storage but omits it from history responses.

Verify that an unrelated user cannot retrieve another person's active pickup details or operate their ride. Pending and suspended users receive no operational lists. Location is not tracked. See [dispatch tests](../tests/dispatch.test.ts) and [pilot test](../tests/pilot.mjs).

## Mobile experience and pilot checks

### PR-09 Mobile use

The interface supports phone-sized screens, live updates and in-app alerts. The primary flow must fit a 320 px viewport without horizontal scrolling. Offers take priority on the driver's screen. Installation and background notifications require HTTPS and a compatible browser, and notifications require permission. Sound requires an initial user interaction. Wi-Fi preview uses unencrypted HTTP and is intended for synthetic data on a trusted network.

Verify that the pilot flow can be exercised at phone widths, including request, offer, arrival and completion. The [pilot test](../tests/pilot.mjs) checks phone widths and the live flow. Actual notification delivery is not established by that test.

Use the [physical phone checklist](pilot-guide.md#test-on-actual-phones) for lock-screen behavior, reconnects, sound and battery-saving modes. Check the [verification record](verification.md) for what the automated runs covered.

## Outside this pilot

Sikad leaves fares and payments to participants. It does not track driver location, calculate an ETA or coordinate multiple subdivisions. Avoid promising an available driver, a specific pickup time or guaranteed notification delivery.
